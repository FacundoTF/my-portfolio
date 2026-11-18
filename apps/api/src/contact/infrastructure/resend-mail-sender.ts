import { AppError } from "../../shared/errors.ts";
import type { MailSender, OutgoingMail } from "../application/ports.ts";

const RESEND_EMAILS_URL = "https://api.resend.com/emails";
const DEFAULT_TIMEOUT_MS = 10_000;

export interface ResendMailSenderOptions {
  readonly apiKey: string;
  readonly fetch?: typeof fetch;
  readonly timeoutMs?: number;
}

const deliveryFailed = (cause: unknown) =>
  new AppError("upstream_error", "The message could not be delivered", { cause });

/** Resend's error bodies carry `name` and `message`; nothing else is read or logged. */
async function describeRejection(response: Response): Promise<string> {
  const base = `Resend rejected the request with status ${response.status}`;
  try {
    const body = (await response.json()) as { name?: unknown; message?: unknown };
    const parts = [body.name, body.message].filter((part) => typeof part === "string");
    return parts.length > 0 ? `${base}: ${parts.join(": ")}` : base;
  } catch {
    return base;
  }
}

/** Calls the Resend REST API directly, so there is no SDK dependency. */
export class ResendMailSender implements MailSender {
  readonly #apiKey: string;
  readonly #fetch: typeof fetch;
  readonly #timeoutMs: number;

  constructor({
    apiKey,
    fetch = globalThis.fetch,
    timeoutMs = DEFAULT_TIMEOUT_MS,
  }: ResendMailSenderOptions) {
    this.#apiKey = apiKey;
    this.#fetch = fetch;
    this.#timeoutMs = timeoutMs;
  }

  async send(mail: OutgoingMail): Promise<void> {
    let response: Response;
    try {
      response = await this.#fetch(RESEND_EMAILS_URL, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.#apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: mail.from,
          to: [mail.to],
          reply_to: mail.replyTo,
          subject: mail.subject,
          text: mail.text,
        }),
        signal: AbortSignal.timeout(this.#timeoutMs),
      });
    } catch (error) {
      throw deliveryFailed(error);
    }

    if (!response.ok) throw deliveryFailed(new Error(await describeRejection(response)));
    await response.body?.cancel();
  }
}
