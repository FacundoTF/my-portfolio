import { type ContactMessageInput, contactMessageSchema } from "@portfolio/shared";

export const CONTACT_FIELDS = ["name", "email", "message"] as const;
export type ContactField = (typeof CONTACT_FIELDS)[number];

/** `website` is the honeypot: real visitors never see it, so it stays empty for them. */
export type ContactValues = Record<ContactField | "website", string>;

/** Stable issue codes from the shared schema (or the server), at most one per field. */
export type FieldCodes = Partial<Record<ContactField, string>>;

export const EMPTY_VALUES: ContactValues = { name: "", email: "", message: "", website: "" };

export type ValidationResult =
  | { ok: true; body: ContactMessageInput }
  | { ok: false; codes: FieldCodes };

function isContactField(path: unknown): path is ContactField {
  return (CONTACT_FIELDS as readonly unknown[]).includes(path);
}

export function validateContact(values: ContactValues): ValidationResult {
  const parsed = contactMessageSchema.safeParse({
    name: values.name,
    email: values.email,
    message: values.message,
    // An empty honeypot is left out of the payload entirely.
    website: values.website === "" ? undefined : values.website,
  });
  if (parsed.success) return { ok: true, body: parsed.data };

  const codes: FieldCodes = {};
  for (const issue of parsed.error.issues) {
    const field = issue.path[0];
    if (isContactField(field) && !(field in codes)) codes[field] = issue.message;
  }
  return { ok: false, codes };
}

/** Reads the `details.issues` of a server `validation_error`, keeping only known fields. */
export function codesFromServerDetails(details: unknown): FieldCodes {
  const issues =
    typeof details === "object" && details !== null && "issues" in details
      ? details.issues
      : undefined;
  const codes: FieldCodes = {};
  if (!Array.isArray(issues)) return codes;
  for (const issue of issues as unknown[]) {
    if (typeof issue !== "object" || issue === null) continue;
    const { path, code } = issue as { path?: unknown; code?: unknown };
    if (isContactField(path) && typeof code === "string" && !(path in codes)) codes[path] = code;
  }
  return codes;
}

export function firstInvalidField(codes: FieldCodes): ContactField | undefined {
  return CONTACT_FIELDS.find((field) => field in codes);
}
