import { act, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { dictionaries } from "../../i18n/dictionaries/index.ts";
import { I18nProvider } from "../../i18n/index.ts";
import { jsonResponse, stubFetch, visit } from "../../test/helpers.ts";
import { ContactSection } from "./ContactSection.tsx";

type Locale = "en" | "es";

function setup(locale: Locale = "en") {
  visit(`/${locale}`);
  render(
    <I18nProvider>
      <ContactSection />
    </I18nProvider>,
  );
  const t = dictionaries[locale].sections.contact;
  return {
    t,
    name: () => screen.getByRole("textbox", { name: t.fields.name }),
    email: () => screen.getByRole("textbox", { name: t.fields.email }),
    message: () => screen.getByRole("textbox", { name: t.fields.message }),
    send: () => screen.getByRole("button", { name: t.submit }),
  };
}

async function fillValid(form: ReturnType<typeof setup>) {
  await userEvent.type(form.name(), "Ada Lovelace");
  await userEvent.type(form.email(), "ada@example.com");
  await userEvent.type(form.message(), "Hello, I would like to talk.");
}

const accepted = () => jsonResponse({ status: "accepted" }, { status: 202 });
const apiError = (status: number, code: string, details?: unknown, headers?: HeadersInit) =>
  jsonResponse({ error: { code, message: code, details } }, { status, headers });

describe.each(["en", "es"] as const)("ContactSection validation (%s)", (locale) => {
  it("shows a translated message per field and focuses the first invalid one", async () => {
    const fetchMock = stubFetch(accepted);
    const form = setup(locale);

    await userEvent.click(form.send());

    expect(fetchMock).not.toHaveBeenCalled();
    expect(form.name()).toHaveAccessibleDescription(form.t.errors.name_too_short);
    expect(form.email()).toHaveAccessibleDescription(form.t.errors.email_invalid);
    expect(form.message()).toHaveAccessibleDescription(new RegExp(form.t.errors.message_too_short));
    for (const field of [form.name(), form.email(), form.message()]) {
      expect(field).toHaveAttribute("aria-invalid", "true");
    }
    expect(form.name()).toHaveFocus();
    expect(screen.getByRole("status")).toHaveTextContent(form.t.fieldsInvalid);
  });

  it("revalidates a field on blur once a submit was attempted, and clears fixed errors", async () => {
    stubFetch(accepted);
    const form = setup(locale);

    await userEvent.type(form.email(), "nope");
    await userEvent.tab();
    expect(form.email()).not.toHaveAttribute("aria-invalid");

    await userEvent.click(form.send());
    await userEvent.clear(form.email());
    await userEvent.type(form.email(), "ada@example.com");

    expect(form.email()).not.toHaveAttribute("aria-invalid");
    expect(form.name()).toHaveAttribute("aria-invalid", "true");
  });
});

describe("ContactSection field markup", () => {
  it("labels and constrains the fields, and counts the message length", async () => {
    stubFetch(accepted);
    const form = setup();

    expect(form.name()).toHaveAttribute("autocomplete", "name");
    expect(form.name()).toHaveAttribute("maxlength", "100");
    expect(form.name()).toBeRequired();
    expect(form.email()).toHaveAttribute("type", "email");
    expect(form.email()).toHaveAttribute("autocomplete", "email");
    expect(form.email()).toHaveAttribute("maxlength", "254");
    expect(form.message()).toHaveAttribute("maxlength", "5000");
    expect(form.message()).toHaveAccessibleDescription("0 / 5000 characters");

    await userEvent.type(form.message(), "Hey");
    expect(form.message()).toHaveAccessibleDescription("3 / 5000 characters");
  });

  it("keeps the honeypot out of reach of people and assistive technology", () => {
    stubFetch(accepted);
    setup();

    expect(screen.getAllByRole("textbox")).toHaveLength(3);
    expect(screen.queryByLabelText(/website/i)).not.toBeInTheDocument();
    const trap = document.querySelector<HTMLInputElement>("input[name='website']")!;
    expect(trap).toHaveAttribute("tabindex", "-1");
    expect(trap).toHaveAttribute("autocomplete", "off");
    expect(trap.closest("[aria-hidden='true']")).not.toBeNull();
  });
});

describe("ContactSection submission", () => {
  it("posts the exact JSON, announces success, resets the form and allows another message", async () => {
    const fetchMock = stubFetch(accepted);
    const form = setup();
    await fillValid(form);

    await userEvent.click(form.send());

    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent(form.t.success));
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe("/api/contact");
    expect(init?.method).toBe("POST");
    expect(JSON.parse(init!.body as string)).toEqual({
      name: "Ada Lovelace",
      email: "ada@example.com",
      message: "Hello, I would like to talk.",
    });
    expect(screen.getByRole("status")).toHaveFocus();
    expect(screen.queryByRole("textbox", { name: form.t.fields.name })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: form.t.sendAnother }));

    expect(form.name()).toHaveValue("");
    expect(form.message()).toHaveValue("");
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("sends a filled honeypot so the server can drop the message", async () => {
    const fetchMock = stubFetch(accepted);
    const form = setup();
    await fillValid(form);
    await userEvent.type(document.querySelector("input[name='website']")!, "spam");

    await userEvent.click(form.send());

    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    expect(JSON.parse(fetchMock.mock.calls[0]![1]!.body as string)).toMatchObject({
      website: "spam",
    });
  });

  it("disables the submit button while the request is in flight", async () => {
    let respond!: (response: Response) => void;
    const fetchMock = stubFetch(
      () => new Promise<Response>((resolve) => (respond = resolve)) as never,
    );
    const form = setup();
    await fillValid(form);

    await userEvent.click(form.send());

    const busy = screen.getByRole("button", { name: form.t.submitting });
    expect(busy).toBeDisabled();
    await userEvent.click(busy);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    await act(() => Promise.resolve(respond(accepted())));
    expect(await screen.findByText(form.t.success)).toBeInTheDocument();
  });

  it("maps server validation issues onto their fields and keeps the input", async () => {
    stubFetch(() =>
      apiError(400, "validation_error", {
        issues: [
          { path: "email", code: "email_invalid" },
          {
            path: "message",
            code: "message_too_long",
          },
        ],
      }),
    );
    const form = setup();
    await fillValid(form);

    await userEvent.click(form.send());

    await waitFor(() => expect(form.email()).toHaveAttribute("aria-invalid", "true"));
    expect(form.email()).toHaveAccessibleDescription(form.t.errors.email_invalid);
    expect(form.message()).toHaveAccessibleDescription(new RegExp(form.t.errors.message_too_long));
    expect(form.name()).not.toHaveAttribute("aria-invalid");
    expect(form.email()).toHaveFocus();
    expect(form.email()).toHaveValue("ada@example.com");
    expect(form.send()).toBeEnabled();
  });

  it.each([
    [3600, "in 60 minutes"],
    [61, "in 2 minutes"],
    [30, "in 1 minute"],
  ])("tells the visitor to retry later on a 429 (%s s)", async (seconds, expected) => {
    stubFetch(() => apiError(429, "rate_limited", { retryAfterSeconds: seconds }));
    const form = setup();
    await fillValid(form);

    await userEvent.click(form.send());

    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent(expected));
    expect(form.name()).toHaveValue("Ada Lovelace");
  });

  it("falls back to a time-less 429 message, and translates it in Spanish", async () => {
    stubFetch(() => apiError(429, "rate_limited"));
    const form = setup("es");
    await fillValid(form);

    await userEvent.click(form.send());

    expect(await screen.findByText(form.t.rateLimitedLater)).toBeInTheDocument();
  });

  it.each([
    ["413", () => apiError(413, "payload_too_large")],
    ["502", () => apiError(502, "upstream_error")],
    ["500", () => apiError(500, "internal_error")],
    ["network failure", () => Promise.reject(new TypeError("offline")) as never],
  ])("shows one generic error on %s and keeps the input", async (_label, respond) => {
    stubFetch(respond);
    const form = setup();
    await fillValid(form);

    await userEvent.click(form.send());

    expect(await screen.findByText(form.t.generic)).toBeInTheDocument();
    expect(form.message()).toHaveValue("Hello, I would like to talk.");
    expect(form.send()).toBeEnabled();
  });
});
