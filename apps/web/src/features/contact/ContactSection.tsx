import { useEffect, useRef } from "react";
import { useI18n } from "../../i18n/index.ts";
import { PixelButton, PixelCard, Section } from "../../ui/index.ts";
import { ContactForm } from "./components/index.ts";
import "./ContactSection.css";
import { useContactForm } from "./useContactForm.ts";

export function ContactSection() {
  const { t } = useI18n();
  const copy = t.sections.contact;
  const form = useContactForm();
  const noticeRef = useRef<HTMLDivElement>(null);
  const sent = form.status === "success";

  // The form unmounts on success, which would drop focus to the page; the notice takes it instead.
  useEffect(() => {
    if (sent) noticeRef.current?.focus();
  }, [sent]);

  return (
    <Section id="contact" heading={copy.heading}>
      <PixelCard className="contact">
        <p>{copy.intro}</p>
        {/* Always mounted so assistive tech registers the region before its text changes. */}
        <div
          ref={noticeRef}
          role="status"
          aria-live="polite"
          tabIndex={-1}
          data-status={form.status}
          className="contact__notice"
        >
          {form.notice}
        </div>
        {sent ? (
          <PixelButton onClick={form.reset}>{copy.sendAnother}</PixelButton>
        ) : (
          <ContactForm
            labels={copy}
            values={form.values}
            errors={form.errors}
            submitting={form.status === "submitting"}
            onChange={form.setValue}
            onBlur={form.blur}
            onSubmit={form.submit}
          />
        )}
      </PixelCard>
    </Section>
  );
}
