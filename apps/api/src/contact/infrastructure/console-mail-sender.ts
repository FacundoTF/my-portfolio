import type { Logger } from "../../shared/http/logger.ts";
import type { MailSender, OutgoingMail } from "../application/ports.ts";

/** Development stand-in used when no Resend API key is configured: prints the mail instead. */
export class ConsoleMailSender implements MailSender {
  readonly #logger: Pick<Logger, "info">;

  constructor(logger: Pick<Logger, "info">) {
    this.#logger = logger;
  }

  send(mail: OutgoingMail): Promise<void> {
    this.#logger.info(
      [
        "[mail] Resend is not configured; printing the message instead of sending it",
        `From: ${mail.from}`,
        `To: ${mail.to}`,
        `Reply-To: ${mail.replyTo}`,
        `Subject: ${mail.subject}`,
        "",
        mail.text,
      ].join("\n"),
    );
    return Promise.resolve();
  }
}
