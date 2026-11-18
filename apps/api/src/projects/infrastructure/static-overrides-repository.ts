import { z } from "zod";
import bundledOverrides from "../../../content/project-overrides.json" with { type: "json" };
import type { OverridesRepository } from "../application/ports.ts";
import type { ProjectOverrides } from "../domain/project.ts";

const httpUrl = z.url({ protocol: /^https?$/, error: "must be an http(s) URL" });

const nonEmptyText = z.string().min(1, { error: "must not be empty" });

const overridesSchema = z.record(
  z.string(),
  z.strictObject({
    description: z
      .strictObject({
        es: nonEmptyText.optional(),
        en: nonEmptyText.optional(),
      })
      .optional(),
    homepageUrl: httpUrl.nullable().optional(),
    order: z.number().finite().optional(),
    hidden: z.boolean().optional(),
  }),
);

/** Throws an `Error` listing every offending path, so a bad content file fails fast at startup. */
export function parseProjectOverrides(raw: unknown): ProjectOverrides {
  const parsed = overridesSchema.safeParse(raw);
  if (parsed.success) return parsed.data;
  const problems = parsed.error.issues.map(
    (issue) => `  - ${issue.path.join(".") || "(root)"}: ${issue.message}`,
  );
  throw new Error(`Invalid project overrides:\n${problems.join("\n")}`);
}

/**
 * Overrides shipped with the code. The JSON is imported statically, so it is bundled with the app
 * and needs no file-read permission at runtime.
 */
export class StaticOverridesRepository implements OverridesRepository {
  readonly #overrides: ProjectOverrides;

  constructor(raw: unknown = bundledOverrides) {
    this.#overrides = parseProjectOverrides(raw);
  }

  findAll(): Promise<ProjectOverrides> {
    return Promise.resolve(this.#overrides);
  }
}
