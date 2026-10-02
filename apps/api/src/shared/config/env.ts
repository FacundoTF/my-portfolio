import { fileURLToPath } from "node:url";
import { z } from "zod";

export type AppEnv = "development" | "production" | "test";

export interface Config {
  readonly appEnv: AppEnv;
  readonly port: number;
  /** Public base URL without a trailing slash. */
  readonly siteUrl: string;
  /** Directory with the built web app (`apps/web/dist` unless `WEB_DIST_DIR` says otherwise). */
  readonly webDistDir: string;
  readonly contact: {
    readonly resendApiKey: string | null;
    readonly toEmail: string;
    readonly fromEmail: string;
    readonly rateLimitMax: number;
    readonly rateLimitWindowSeconds: number;
  };
  readonly github: {
    readonly token: string | null;
    readonly username: string | null;
    readonly topic: string;
    readonly cacheTtlSeconds: number;
  };
}

/** Lists the offending variable names only; values are never included because they may be secrets. */
export class ConfigError extends Error {
  readonly variables: readonly string[];

  constructor(problems: ReadonlyMap<string, string>) {
    const lines = [...problems].map(([name, problem]) => `  - ${name}: ${problem}`);
    super(`Invalid environment configuration:\n${lines.join("\n")}`);
    this.name = "ConfigError";
    this.variables = [...problems.keys()];
  }
}

/** Resolved from this module, not the working directory: this file lives in apps/api/src/shared/config. */
const DEFAULT_WEB_DIST_DIR = fileURLToPath(new URL("../../../../web/dist", import.meta.url));

const DEFAULT_TO_EMAIL = "facundo.farneda@proton.me";
const DEFAULT_FROM_EMAIL = "Portfolio <onboarding@resend.dev>";

const positiveInteger = (max = Number.MAX_SAFE_INTEGER) => {
  const message = max === Number.MAX_SAFE_INTEGER
    ? "must be a positive integer"
    : `must be a positive integer up to ${max}`;
  return z
    .string({ error: message })
    .regex(/^\d+$/, { error: message })
    .transform(Number)
    .refine((n) => n >= 1 && n <= max, { error: message });
};

const text = () => z.string({ error: "must be a string" });

const envSchema = z
  .object({
    APP_ENV: z
      .enum(["development", "production", "test"], {
        error: "must be development, production or test",
      })
      .default("development"),
    PORT: positiveInteger(65535).default(8000),
    SITE_URL: z
      .url({ protocol: /^https?$/, error: "must be an http(s) URL" })
      .transform((url) => url.replace(/\/+$/, ""))
      .optional(),
    WEB_DIST_DIR: text().optional(),
    RESEND_API_KEY: text().optional(),
    CONTACT_TO_EMAIL: z.email({ error: "must be an email address" }).default(
      DEFAULT_TO_EMAIL,
    ),
    CONTACT_FROM_EMAIL: text().default(DEFAULT_FROM_EMAIL),
    CONTACT_RATE_LIMIT_MAX: positiveInteger().default(5),
    CONTACT_RATE_LIMIT_WINDOW_SECONDS: positiveInteger()
      .default(3600),
    GITHUB_TOKEN: text().optional(),
    GITHUB_USERNAME: text().optional(),
    GITHUB_TOPIC: text().default("portfolio"),
    PROJECTS_CACHE_TTL_SECONDS: positiveInteger().default(3600),
  })
  .superRefine((env, ctx) => {
    if (env.APP_ENV !== "production") return;
    for (const name of ["SITE_URL", "RESEND_API_KEY", "GITHUB_USERNAME"] as const) {
      if (env[name] === undefined) {
        ctx.addIssue({
          code: "custom",
          path: [name],
          message: "is required in production",
        });
      }
    }
  });

/** Treats empty values (e.g. `SITE_URL=` copied from `.env.example`) as unset. */
function normalize(env: Record<string, string | undefined>): Record<string, string> {
  const result: Record<string, string> = {};
  for (const [name, value] of Object.entries(env)) {
    const trimmed = value?.trim();
    if (trimmed) result[name] = trimmed;
  }
  return result;
}

export function loadConfig(env: Record<string, string | undefined>): Config {
  const parsed = envSchema.safeParse(normalize(env));
  if (!parsed.success) {
    const problems = new Map<string, string>();
    for (const issue of parsed.error.issues) {
      const name = String(issue.path[0] ?? "environment");
      if (!problems.has(name)) problems.set(name, issue.message);
    }
    throw new ConfigError(problems);
  }

  const v = parsed.data;
  return Object.freeze({
    appEnv: v.APP_ENV,
    port: v.PORT,
    siteUrl: v.SITE_URL ?? `http://localhost:${v.PORT}`,
    webDistDir: v.WEB_DIST_DIR ?? DEFAULT_WEB_DIST_DIR,
    contact: Object.freeze({
      resendApiKey: v.RESEND_API_KEY ?? null,
      toEmail: v.CONTACT_TO_EMAIL,
      fromEmail: v.CONTACT_FROM_EMAIL,
      rateLimitMax: v.CONTACT_RATE_LIMIT_MAX,
      rateLimitWindowSeconds: v.CONTACT_RATE_LIMIT_WINDOW_SECONDS,
    }),
    github: Object.freeze({
      token: v.GITHUB_TOKEN ?? null,
      username: v.GITHUB_USERNAME ?? null,
      topic: v.GITHUB_TOPIC,
      cacheTtlSeconds: v.PROJECTS_CACHE_TTL_SECONDS,
    }),
  });
}
