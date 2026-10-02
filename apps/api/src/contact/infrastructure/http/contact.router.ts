import { Router } from "@oak/oak";
import { contactMessageSchema } from "@portfolio/shared";
import { AppError } from "../../../shared/errors.ts";
import { getClientIp } from "../../../shared/http/client-ip.ts";
import { readJsonBody } from "../../../shared/http/json-body.ts";
import type { Logger } from "../../../shared/http/logger.ts";
import type { SendContactMessage } from "../../application/send-contact-message.ts";

export interface ContactRouterDeps {
  readonly sendContactMessage: Pick<SendContactMessage, "execute">;
  readonly logger: Pick<Logger, "info">;
}

export function createContactRouter({ sendContactMessage, logger }: ContactRouterDeps): Router {
  return new Router().post("/api/contact", async (ctx) => {
    const parsed = contactMessageSchema.safeParse(await readJsonBody(ctx));
    if (!parsed.success) {
      // The shared schema uses stable codes as issue messages; the client translates them.
      const issues = parsed.error.issues.map((issue) => ({
        path: issue.path.join("."),
        code: issue.message,
      }));
      throw new AppError("validation_error", "Request validation failed", { details: { issues } });
    }

    // Requests without a remote address all share the "unknown" bucket: failing closed for them
    // is safer than leaving an unlimited path.
    const outcome = await sendContactMessage.execute({
      submission: parsed.data,
      clientIp: getClientIp(ctx),
    });
    if (outcome === "ignored") logger.info("Contact submission ignored by honeypot");

    ctx.response.status = 202;
    ctx.response.body = { status: "accepted" };
  });
}
