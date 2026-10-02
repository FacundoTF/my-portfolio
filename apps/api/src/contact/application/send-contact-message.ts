import { AppError } from "../../shared/errors.ts";
import {
  type ContactMessage,
  type ContactSubmission,
  createContactMessage,
  isHoneypotTriggered,
} from "../domain/contact-message.ts";
import type { MailSender, OutgoingMail, RateLimiter } from "./ports.ts";

export interface SendContactMessageDeps {
  readonly mailSender: MailSender;
  readonly rateLimiter: RateLimiter;
  readonly toEmail: string;
  readonly fromEmail: string;
  readonly clock?: () => Date;
}

export interface SendContactMessageCommand {
  readonly submission: ContactSubmission;
  readonly clientIp: string;
}

/** `ignored` is a honeypot hit: callers answer as for a success so bots learn nothing. */
export type SendContactMessageOutcome = "sent" | "ignored";

function composeMail(message: ContactMessage, to: string, from: string): OutgoingMail {
  return {
    to,
    from,
    replyTo: message.email,
    subject: `[Portfolio] New message from ${message.name}`,
    text: [
      `Name: ${message.name}`,
      `Email: ${message.email}`,
      `Received: ${message.receivedAt.toISOString()}`,
      "",
      message.message,
    ].join("\n"),
  };
}

export class SendContactMessage {
  readonly #deps: SendContactMessageDeps;

  constructor(deps: SendContactMessageDeps) {
    this.#deps = deps;
  }

  async execute(command: SendContactMessageCommand): Promise<SendContactMessageOutcome> {
    const { mailSender, rateLimiter, toEmail, fromEmail, clock = () => new Date() } = this.#deps;
    const { submission, clientIp } = command;

    // Checked before the rate limiter so bots neither get a different answer nor use up quota.
    if (isHoneypotTriggered(submission)) return "ignored";

    const limit = await rateLimiter.consume(clientIp);
    if (!limit.allowed) {
      throw new AppError("rate_limited", "Too many messages, please try again later", {
        details: { retryAfterSeconds: limit.retryAfterSeconds },
      });
    }

    const message = createContactMessage(submission, clock());
    await mailSender.send(composeMail(message, toEmail, fromEmail));
    return "sent";
  }
}
