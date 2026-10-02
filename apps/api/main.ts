import { SendContactMessage } from "./src/contact/application/send-contact-message.ts";
import { ConsoleMailSender } from "./src/contact/infrastructure/console-mail-sender.ts";
import { createContactRouter } from "./src/contact/infrastructure/http/contact.router.ts";
import { KvRateLimiter } from "./src/contact/infrastructure/kv-rate-limiter.ts";
import { ResendMailSender } from "./src/contact/infrastructure/resend-mail-sender.ts";
import { ConfigError, loadConfig } from "./src/shared/config/env.ts";
import { createApp } from "./src/shared/http/app.ts";
import { consoleLogger as logger } from "./src/shared/http/logger.ts";

/** Composition root: the only place where adapters are chosen and wired to use cases. */
async function main() {
  let config;
  try {
    config = loadConfig(Deno.env.toObject());
  } catch (error) {
    if (error instanceof ConfigError) {
      console.error(error.message);
      Deno.exit(1);
    }
    throw error;
  }

  const kv = await Deno.openKv();

  const { contact } = config;
  const sendContactMessage = new SendContactMessage({
    mailSender: contact.resendApiKey
      ? new ResendMailSender({ apiKey: contact.resendApiKey })
      : new ConsoleMailSender(logger),
    rateLimiter: new KvRateLimiter({
      kv,
      namespace: ["rate_limit", "contact"],
      max: contact.rateLimitMax,
      windowSeconds: contact.rateLimitWindowSeconds,
    }),
    toEmail: contact.toEmail,
    fromEmail: contact.fromEmail,
  });

  const app = createApp({
    config,
    logger,
    routers: [createContactRouter({ sendContactMessage, logger })],
  });
  app.addEventListener("listen", ({ port }) => {
    console.log(`API listening on http://localhost:${port} (${config.appEnv})`);
  });
  return app.listen({ port: config.port });
}

await main();
