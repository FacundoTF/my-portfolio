import { useId } from "react";
import "./ContactForm.css";

interface ContactFieldProps {
  name: "name" | "email" | "message";
  label: string;
  value: string;
  error?: string;
  maxLength: number;
  autoComplete: string;
  type?: "text" | "email";
  /** Renders a textarea with a character counter instead of a single-line input. */
  multiline?: { counterLabel: string };
  inputRef: (element: HTMLInputElement | HTMLTextAreaElement | null) => void;
  onChange: (value: string) => void;
  onBlur: () => void;
}

/** Labelled control; its error and counter are linked through `aria-describedby`. */
export function ContactField(props: ContactFieldProps) {
  const { name, label, value, error, maxLength, multiline, type = "text" } = props;
  const id = useId();
  const errorId = `${id}-error`;
  const counterId = `${id}-count`;
  const describedBy =
    [error ? errorId : null, multiline ? counterId : null].filter(Boolean).join(" ") || undefined;
  const shared = {
    id,
    name,
    value,
    maxLength,
    required: true,
    autoComplete: props.autoComplete,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": describedBy,
    className: "contact-field__control",
    onChange: (event: { target: { value: string } }) => props.onChange(event.target.value),
    onBlur: props.onBlur,
    ref: props.inputRef,
  } as const;

  return (
    <div className="contact-field">
      <label htmlFor={id}>{label}</label>
      {multiline ? <textarea {...shared} rows={6} /> : <input {...shared} type={type} />}
      {multiline && (
        <p id={counterId} className="contact-field__counter">
          {value.length} / {maxLength} {multiline.counterLabel}
        </p>
      )}
      {error && (
        <p id={errorId} className="contact-field__error">
          {error}
        </p>
      )}
    </div>
  );
}
