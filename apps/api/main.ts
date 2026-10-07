import { SendContactMessage } from "./src/contact/application/send-contact-message.ts";
import { ConsoleMailSender } from "./src/contact/infrastructure/console-mail-sender.ts";
import { createContactRouter } from "./src/contact/infrastructure/http/contact.router.ts";
import { KvRateLimiter } from "./src/contact/infrastructure/kv-rate-limiter.ts";
import { ResendMailSender } from "./src/contact/infrastructure/resend-mail-sender.ts";
import { ListProjects } from "./src/projects/application/list-projects.ts";
import {
  emptyProjectSource,
  noProjectCache,
} from "./src/projects/infrastructure/disabled-projects.ts";
import { GithubProjectSource } from "./src/projects/infrastructure/github-project-source.ts";
import { createProjectsRouter } from "./src/projects/infrastructure/http/projects.router.ts";
import { KvProjectCache } from "./src/projects/infrastructure/kv-project-cache.ts";
import { StaticOverridesRepository } from "./src/projects/infrastructure/static-overrides-repository.ts";
import { ConfigError, loadConfig } from "./src/shared/config/env.ts";
import { createApp } from "./src/shared/http/app.ts";
import { consoleLogger as logger } from "./src/shared/http/logger.ts";
import { loadWebMiddleware } from "./src/shared/http/web/web-middleware.ts";

/** Composition root: the only place where adapters are chosen and wired to use cases. */
async function main() {
  let config;
  let web;
  try {
    config = loadConfig(Deno.env.toObject());
    web = await loadWebMiddleware({
      distDir: config.webDistDir,
      siteUrl: config.siteUrl,
      production: config.appEnv === "production",
      logger,
    });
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

  const { github } = config;
  if (github.username === null) {
    logger.info("GITHUB_USERNAME is not set: projects are disabled and /api/projects is empty");
  }
  const { username } = github;
  const projectBackends = username === null
    ? { source: emptyProjectSource, cache: noProjectCache }
    : {
      source: new GithubProjectSource({ username, topic: github.topic, token: github.token }),
      cache: new KvProjectCache({ kv, username, topic: github.topic }),
    };
  const listProjects = new ListProjects({
    ...projectBackends,
    overrides: new StaticOverridesRepository(),
    logger,
    cacheTtlSeconds: github.cacheTtlSeconds,
    hiddenTopic: github.topic,
  });

  const app = createApp({
    config,
    logger,
    web,
    routers: [
      createContactRouter({ sendContactMessage, logger }),
      createProjectsRouter({ listProjects }),
    ],
  });
  app.addEventListener("listen", ({ port }) => {
    console.log(`API listening on http://localhost:${port} (${config.appEnv})`);
  });
  return app.listen({ port: config.port });
}

await main();
