import { useI18n } from "../../i18n/index.ts";
import { CredentialList, Section } from "../../ui/index.ts";
import { certificationsContent } from "./content/index.ts";

export function CertificationsSection() {
  const { locale, t } = useI18n();
  const { heading, listLabel } = t.sections.certifications;
  return (
    <Section id="certifications" heading={heading}>
      <CredentialList items={certificationsContent[locale].entries} label={listLabel} />
    </Section>
  );
}
