import type { Hono } from "hono";
import { SendContactMessage } from "./contact/application/send-contact-message.ts";
import { ConsoleMailSender } from "./contact/infrastructure/console-mail-sender.ts";
import { createContactRouter } from "./contact/infrastructure/http/contact.router.ts";
import { MemoryRateLimiter } from "./contact/infrastructure/memory-rate-limiter.ts";
import { RedisRateLimiter } from "./contact/infrastructure/redis-rate-limiter.ts";
import { ResendMailSender } from "./contact/infrastructure/resend-mail-sender.ts";
import { ListProjects } from "./projects/application/list-projects.ts";
import { emptyProjectSource, noProjectCache } from "./projects/infrastructure/disabled-projects.ts";
import { GithubProjectSource } from "./projects/infrastructure/github-project-source.ts";
import { createProjectsRouter } from "./projects/infrastructure/http/projects.router.ts";
import { MemoryProjectCache } from "./projects/infrastructure/memory-project-cache.ts";
import { RedisProjectCache } from "./projects/infrastructure/redis-project-cache.ts";
import { StaticOverridesRepository } from "./projects/infrastructure/static-overrides-repository.ts";
import type { Config } from "./shared/config/env.ts";
import { createApp } from "./shared/http/app.ts";
import { consoleLogger as logger } from "./shared/http/logger.ts";
import { createWebRouter, webNotFound } from "./shared/http/web/web-router.ts";
import { createRedisClient } from "./shared/redis/redis-client.ts";

/**
 * Composition root: the only place where adapters are chosen and wired to use cases. Shared by
 * the Vercel function (`vercel.ts`) and the local server (`dev.ts`).
 */
export function composeApp(config: Config): Hono {
  const redis = config.redis === null ? null : createRedisClient(config.redis);
  if (redis === null) {
    logger.info("Redis is not configured: rate limits and the projects cache live in memory");
  }

  const { contact } = config;
  const sendContactMessage = new SendContactMessage({
    mailSender: contact.resendApiKey
      ? new ResendMailSender({ apiKey: contact.resendApiKey })
      : new ConsoleMailSender(logger),
    rateLimiter:
      redis === null
        ? new MemoryRateLimiter({
            max: contact.rateLimitMax,
            windowSeconds: contact.rateLimitWindowSeconds,
          })
        : new RedisRateLimiter({
            redis,
            namespace: "rate_limit:contact",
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
  const projectBackends =
    username === null
      ? { source: emptyProjectSource, cache: noProjectCache }
      : {
          source: new GithubProjectSource({ username, topic: github.topic, token: github.token }),
          cache:
            redis === null
              ? new MemoryProjectCache()
              : new RedisProjectCache({ redis, username, topic: github.topic }),
        };
  const listProjects = new ListProjects({
    ...projectBackends,
    overrides: new StaticOverridesRepository(),
    logger,
    cacheTtlSeconds: github.cacheTtlSeconds,
    hiddenTopic: github.topic,
  });

  return createApp({
    config,
    logger,
    routers: [
      createWebRouter(),
      createContactRouter({ sendContactMessage, logger, trustProxy: config.onVercel }),
      createProjectsRouter({ listProjects }),
    ],
    pageNotFound: webNotFound,
  });
}
