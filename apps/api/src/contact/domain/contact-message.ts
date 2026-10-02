/** Raw visitor input after schema validation. `website` is the honeypot field. */
export interface ContactSubmission {
  readonly name: string;
  readonly email: string;
  readonly message: string;
  readonly website?: string;
}

export interface ContactMessage {
  readonly name: string;
  readonly email: string;
  readonly message: string;
  readonly receivedAt: Date;
}

/** Humans never see the honeypot field, so any content in it means an automated submission. */
export function isHoneypotTriggered(submission: ContactSubmission): boolean {
  return (submission.website ?? "").trim() !== "";
}

/** Collapses line breaks so a value can never smuggle extra headers into an email. */
export function toSingleLine(value: string): string {
  return value.replace(/[\r\n]+/g, " ").trim();
}

/** Single-line fields are normalised here; the message body keeps its line breaks. */
export function createContactMessage(
  submission: ContactSubmission,
  receivedAt: Date,
): ContactMessage {
  return {
    name: toSingleLine(submission.name),
    email: toSingleLine(submission.email),
    message: submission.message,
    receivedAt,
  };
}
