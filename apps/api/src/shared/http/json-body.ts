import { AppError } from "../errors.ts";

export const MAX_JSON_BODY_BYTES = 16 * 1024;

function isJson(contentType: string | null): boolean {
  return contentType?.split(";")[0]?.trim().toLowerCase() === "application/json";
}

const tooLarge = () =>
  new AppError("payload_too_large", `Request body must not exceed ${MAX_JSON_BODY_BYTES} bytes`);

/**
 * Reads a bounded JSON body: 415 unless the content type is JSON, 413 when it exceeds
 * `maxBytes` (declared length first, then counted while streaming), 400 when it is not valid JSON.
 */
export async function readJsonBody(
  request: Request,
  maxBytes: number = MAX_JSON_BODY_BYTES,
): Promise<unknown> {
  const { headers, body } = request;

  if (!isJson(headers.get("content-type"))) {
    throw new AppError("unsupported_media_type", "Content-Type must be application/json");
  }
  const declared = Number(headers.get("content-length"));
  if (declared > maxBytes) throw tooLarge();

  const chunks: Uint8Array[] = [];
  let received = 0;
  const reader = body?.getReader();
  while (reader) {
    const { done, value } = await reader.read();
    if (done) break;
    received += value.byteLength;
    if (received > maxBytes) {
      await reader.cancel();
      throw tooLarge();
    }
    chunks.push(value);
  }

  try {
    const bytes = new Uint8Array(received);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.byteLength;
    }
    return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  } catch (cause) {
    throw new AppError("bad_request", "Request body must be valid JSON", { cause });
  }
}
