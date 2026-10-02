import { EMAIL_MAX_LENGTH, MESSAGE_MAX_LENGTH, NAME_MAX_LENGTH } from "@portfolio/shared";
import { type FormEvent, useRef } from "react";
import type { Dictionary } from "../../../i18n/index.ts";
import { PixelButton } from "../../../ui/index.ts";
import type { ContactField as FieldName, ContactValues } from "../validation.ts";
import { ContactField } from "./ContactField.tsx";
import "./ContactForm.css";

export type ContactFormLabels = Dictionary["sections"]["contact"];

interface ContactFormProps {
  labels: ContactFormLabels;
  values: ContactValues;
  errors: Partial<Record<FieldName, string>>;
  submitting: boolean;
  onChange: (field: keyof ContactValues, value: string) => void;
  onBlur: (field: FieldName) => void;
  /** Resolves with the field that should receive focus, if any. */
  onSubmit: () => Promise<FieldName | undefined>;
}

type Control = HTMLInputElement | HTMLTextAreaElement;

export function ContactForm(
  { labels, values, errors, submitting, onChange, onBlur, onSubmit }: ContactFormProps,
) {
  const controls = useRef<Partial<Record<FieldName, Control | null>>>({});
  const bind = (field: FieldName) => (element: Control | null) => {
    controls.current[field] = element;
  };

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const invalid = await onSubmit();
    if (invalid) controls.current[invalid]?.focus();
  }

  const common = (field: FieldName) => ({
    value: values[field],
    error: errors[field],
    inputRef: bind(field),
    onChange: (value: string) => onChange(field, value),
    onBlur: () => onBlur(field),
  });

  return (
    // `noValidate` hands validation to the shared schema so messages are translated and consistent.
    <form noValidate onSubmit={handleSubmit} className="contact-form">
      <p className="contact-form__note">{labels.requiredNote}</p>
      <ContactField
        {...common("name")}
        name="name"
        label={labels.fields.name}
        maxLength={NAME_MAX_LENGTH}
        autoComplete="name"
      />
      <ContactField
        {...common("email")}
        name="email"
        type="email"
        label={labels.fields.email}
        maxLength={EMAIL_MAX_LENGTH}
        autoComplete="email"
      />
      <ContactField
        {...common("message")}
        name="message"
        label={labels.fields.message}
        maxLength={MESSAGE_MAX_LENGTH}
        autoComplete="off"
        multiline={{ counterLabel: labels.fields.characters }}
      />
      {
        /* Honeypot. It stays rendered, only moved off-screen, because bots that skip
          `display: none` fields would never trip a trap hidden that way. It has no label and sits
          in an aria-hidden wrapper with tabIndex -1, so people and assistive tech never reach it. */
      }
      <div aria-hidden="true" className="contact-form__trap">
        <input
          type="text"
          name="website"
          tabIndex={-1}
          autoComplete="off"
          value={values.website}
          onChange={(event) => onChange("website", event.target.value)}
        />
      </div>
      <PixelButton type="submit" disabled={submitting} className="contact-form__submit">
        {submitting ? labels.submitting : labels.submit}
      </PixelButton>
    </form>
  );
}
