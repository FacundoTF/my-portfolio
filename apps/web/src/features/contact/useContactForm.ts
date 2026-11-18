import { useState } from "react";
import { ApiError, request } from "../../api/index.ts";
import { type Dictionary, useI18n } from "../../i18n/index.ts";
import {
  type ContactField,
  type ContactValues,
  codesFromServerDetails,
  EMPTY_VALUES,
  type FieldCodes,
  firstInvalidField,
  validateContact,
} from "./validation.ts";

export type ContactStatus = "idle" | "submitting" | "success" | "error";

/** What went wrong, kept as data so the message follows a later language switch. */
type Failure =
  | { kind: "fields" }
  | { kind: "rateLimited"; retryAfterSeconds?: number }
  | { kind: "generic" };

function failureFor(error: unknown): { failure: Failure; codes: FieldCodes } {
  if (error instanceof ApiError) {
    if (error.code === "validation_error") {
      const codes = codesFromServerDetails(error.details);
      if (firstInvalidField(codes)) return { failure: { kind: "fields" }, codes };
    }
    if (error.code === "rate_limited") {
      return {
        failure: { kind: "rateLimited", retryAfterSeconds: error.retryAfterSeconds },
        codes: {},
      };
    }
  }
  // 413, 5xx and network failures are not actionable for the visitor.
  return { failure: { kind: "generic" }, codes: {} };
}

/** Form state and submission for the contact section; presentation lives in the components. */
export function useContactForm() {
  const { t } = useI18n();
  const copy = t.sections.contact;
  const [values, setValues] = useState<ContactValues>(EMPTY_VALUES);
  const [codes, setCodes] = useState<FieldCodes>({});
  const [attempted, setAttempted] = useState(false);
  const [status, setStatus] = useState<ContactStatus>("idle");
  const [failure, setFailure] = useState<Failure | null>(null);

  function fieldCode(field: ContactField, current: ContactValues): string | undefined {
    const result = validateContact(current);
    return result.ok ? undefined : result.codes[field];
  }

  function setFieldCode(field: ContactField, code: string | undefined) {
    setCodes((previous) => {
      const { [field]: _removed, ...rest } = previous;
      return code === undefined ? rest : { ...rest, [field]: code };
    });
  }

  /** An error that is already showing follows the visitor's edits, so it clears when fixed. */
  function setValue(field: keyof ContactValues, value: string) {
    const next = { ...values, [field]: value };
    setValues(next);
    if (field !== "website" && field in codes) setFieldCode(field, fieldCode(field, next));
  }

  function blur(field: ContactField) {
    if (attempted) setFieldCode(field, fieldCode(field, values));
  }

  /** Resolves with the first field that needs attention, so the form can move focus there. */
  async function submit(): Promise<ContactField | undefined> {
    if (status === "submitting") return undefined;
    setAttempted(true);
    const result = validateContact(values);
    if (!result.ok) {
      setCodes(result.codes);
      setFailure({ kind: "fields" });
      setStatus("error");
      return firstInvalidField(result.codes);
    }

    setCodes({});
    setFailure(null);
    setStatus("submitting");
    try {
      await request("/api/contact", { method: "POST", body: result.body });
    } catch (error) {
      const outcome = failureFor(error);
      setCodes(outcome.codes);
      setFailure(outcome.failure);
      setStatus("error");
      return firstInvalidField(outcome.codes);
    }
    setValues(EMPTY_VALUES);
    setAttempted(false);
    setStatus("success");
    return undefined;
  }

  function reset() {
    setValues(EMPTY_VALUES);
    setCodes({});
    setAttempted(false);
    setFailure(null);
    setStatus("idle");
  }

  // Once every flagged field is fixed, the "check the highlighted fields" notice has nothing to point at.
  const staleFieldsNotice = failure?.kind === "fields" && Object.keys(codes).length === 0;
  const errors: Partial<Record<ContactField, string>> = {};
  for (const [field, code] of Object.entries(codes) as [ContactField, string][]) {
    errors[field] = (copy.errors as Record<string, string>)[code] ?? copy.errors.field_invalid;
  }

  return {
    values,
    errors,
    status,
    notice:
      status === "success"
        ? copy.success
        : failure && !staleFieldsNotice
          ? failureMessage(failure, copy)
          : null,
    setValue,
    blur,
    submit,
    reset,
  };
}

type ContactCopy = Dictionary["sections"]["contact"];

function failureMessage(failure: Failure, copy: ContactCopy): string {
  switch (failure.kind) {
    case "fields":
      return copy.fieldsInvalid;
    case "generic":
      return copy.generic;
    case "rateLimited": {
      if (failure.retryAfterSeconds === undefined) return copy.rateLimitedLater;
      const minutes = Math.max(1, Math.ceil(failure.retryAfterSeconds / 60));
      return minutes === 1
        ? copy.rateLimitedOne
        : copy.rateLimited.replace("{minutes}", String(minutes));
    }
  }
}
