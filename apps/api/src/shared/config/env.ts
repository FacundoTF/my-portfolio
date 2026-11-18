import { z } from "zod";

export type AppEnv = "development" | "production" | "test";

export interface Config {
  readonly appEnv: AppEnv;
  /** Listen port of the local server (`npm run dev:api`, `npm start`); unused on Vercel. */
  readonly port: number;
  /** Public base URL without a trailing slash. */
  readonly siteUrl: string;
  /** Running on Vercel: the client IP comes from the `x-real-ip` header Vercel sets. */
  readonly onVercel: boolean;
  /** Upstash Redis REST connection; `null` falls back to in-memory adapters (not in production). */
  readonly redis: { readonly url: string; readonly token: string } | null;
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

const DEFAULT_TO_EMAIL = "facundo.farneda@proton.me";
const DEFAULT_FROM_EMAIL = "Portfolio <onboarding@resend.dev>";

const positiveInteger = (max = Number.MAX_SAFE_INTEGER) => {
  const message =
    max === Number.MAX_SAFE_INTEGER
      ? "must be a positive integer"
      : `must be a positive integer up to ${max}`;
  return z
    .string({ error: message })
    .regex(/^\d+$/, { error: message })
    .transform(Number)
    .refine((n) => n >= 1 && n <= max, { error: message });
};

const text = () => z.string({ error: "must be a string" });

const httpUrl = () =>
  z
    .url({ protocol: /^https?$/, error: "must be an http(s) URL" })
    .transform((url) => url.replace(/\/+$/, ""));

const envSchema = z
  .object({
    APP_ENV: z
      .enum(["development", "production", "test"], {
        error: "must be development, production or test",
      })
      .default("development"),
    PORT: positiveInteger(65535).default(8000),
    SITE_URL: httpUrl().optional(),
    // System variables Vercel sets on every build and function.
    VERCEL: text().optional(),
    VERCEL_PROJECT_PRODUCTION_URL: text().optional(),
    // Upstash Redis; the Vercel Marketplace integration may name them `KV_REST_API_*` instead.
    UPSTASH_REDIS_REST_URL: httpUrl().optional(),
    UPSTASH_REDIS_REST_TOKEN: text().optional(),
    KV_REST_API_URL: httpUrl().optional(),
    KV_REST_API_TOKEN: text().optional(),
    RESEND_API_KEY: text().optional(),
    CONTACT_TO_EMAIL: z.email({ error: "must be an email address" }).default(DEFAULT_TO_EMAIL),
    CONTACT_FROM_EMAIL: text().default(DEFAULT_FROM_EMAIL),
    CONTACT_RATE_LIMIT_MAX: positiveInteger().default(5),
    CONTACT_RATE_LIMIT_WINDOW_SECONDS: positiveInteger().default(3600),
    GITHUB_TOKEN: text().optional(),
    GITHUB_USERNAME: text().optional(),
    GITHUB_TOPIC: text().default("portfolio"),
    PROJECTS_CACHE_TTL_SECONDS: positiveInteger().default(3600),
  })
  .superRefine((env, ctx) => {
    if (env.APP_ENV !== "production") return;
    const missing = (name: string) =>
      ctx.addIssue({ code: "custom", path: [name], message: "is required in production" });
    if (env.SITE_URL === undefined && env.VERCEL_PROJECT_PRODUCTION_URL === undefined) {
      missing("SITE_URL");
    }
    if (env.RESEND_API_KEY === undefined) missing("RESEND_API_KEY");
    if (env.GITHUB_USERNAME === undefined) missing("GITHUB_USERNAME");
    if (env.UPSTASH_REDIS_REST_URL === undefined && env.KV_REST_API_URL === undefined) {
      missing("UPSTASH_REDIS_REST_URL");
    }
    if (env.UPSTASH_REDIS_REST_TOKEN === undefined && env.KV_REST_API_TOKEN === undefined) {
      missing("UPSTASH_REDIS_REST_TOKEN");
    }
  });

/** `SITE_URL`, else the production domain Vercel reports, else the local server. */
function resolveSiteUrl(siteUrl: string | undefined, vercelHost: string | undefined, port: number) {
  if (siteUrl !== undefined) return siteUrl;
  if (vercelHost !== undefined) return `https://${vercelHost.replace(/\/+$/, "")}`;
  return `http://localhost:${port}`;
}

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
  const redisUrl = v.UPSTASH_REDIS_REST_URL ?? v.KV_REST_API_URL;
  const redisToken = v.UPSTASH_REDIS_REST_TOKEN ?? v.KV_REST_API_TOKEN;
  return Object.freeze({
    appEnv: v.APP_ENV,
    port: v.PORT,
    siteUrl: resolveSiteUrl(v.SITE_URL, v.VERCEL_PROJECT_PRODUCTION_URL, v.PORT),
    onVercel: v.VERCEL !== undefined,
    redis:
      redisUrl !== undefined && redisToken !== undefined
        ? Object.freeze({ url: redisUrl, token: redisToken })
        : null,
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
