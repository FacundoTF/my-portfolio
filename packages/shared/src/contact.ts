import { z } from "zod";

export const NAME_MIN_LENGTH = 2;
export const NAME_MAX_LENGTH = 100;
export const EMAIL_MAX_LENGTH = 254;
export const MESSAGE_MIN_LENGTH = 10;
export const MESSAGE_MAX_LENGTH = 5000;

/**
 * Validation messages are stable codes, not prose, so each client can translate them.
 * `website` is a honeypot: the schema accepts it and the domain layer decides what to do.
 */
export const contactMessageSchema = z.object({
  name: z
    .string({ error: "name_invalid" })
    .trim()
    .min(NAME_MIN_LENGTH, { error: "name_too_short" })
    .max(NAME_MAX_LENGTH, { error: "name_too_long" }),
  email: z
    .string({ error: "email_invalid" })
    .trim()
    .max(EMAIL_MAX_LENGTH, { error: "email_too_long" })
    .pipe(z.email({ error: "email_invalid" })),
  message: z
    .string({ error: "message_invalid" })
    .trim()
    .min(MESSAGE_MIN_LENGTH, { error: "message_too_short" })
    .max(MESSAGE_MAX_LENGTH, { error: "message_too_long" }),
  website: z.string().optional(),
});

export type ContactMessageInput = z.infer<typeof contactMessageSchema>;
