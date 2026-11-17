import { contactMessageSchema } from "@portfolio/shared";
import { Hono } from "hono";
import { AppError } from "../../../shared/errors.ts";
import { getClientIp } from "../../../shared/http/client-ip.ts";
import { readJsonBody } from "../../../shared/http/json-body.ts";
import type { Logger } from "../../../shared/http/logger.ts";
import type { SendContactMessage } from "../../application/send-contact-message.ts";

export interface ContactRouterDeps {
  readonly sendContactMessage: Pick<SendContactMessage, "execute">;
  readonly logger: Pick<Logger, "info">;
  /** Read the client IP from Vercel's `x-real-ip` instead of the socket (see `getClientIp`). */
  readonly trustProxy?: boolean;
}

export function createContactRouter({
  sendContactMessage,
  logger,
  trustProxy = false,
}: ContactRouterDeps): Hono {
  return new Hono().post("/api/contact", async (c) => {
    const parsed = contactMessageSchema.safeParse(await readJsonBody(c.req.raw));
    if (!parsed.success) {
      // The shared schema uses stable codes as issue messages; the client translates them.
      const issues = parsed.error.issues.map((issue) => ({
        path: issue.path.join("."),
        code: issue.message,
      }));
      throw new AppError("validation_error", "Request validation failed", { details: { issues } });
    }

    // Requests without a known address all share the "unknown" bucket: failing closed for them
    // is safer than leaving an unlimited path.
    const outcome = await sendContactMessage.execute({
      submission: parsed.data,
      clientIp: getClientIp(c, trustProxy),
    });
    if (outcome === "ignored") logger.info("Contact submission ignored by honeypot");

    return c.json({ status: "accepted" }, 202);
  });
}
