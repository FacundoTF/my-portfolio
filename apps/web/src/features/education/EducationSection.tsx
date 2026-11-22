import { useI18n } from "../../i18n/index.ts";
import { CredentialList, Section } from "../../ui/index.ts";
import { educationContent } from "./content/index.ts";

export function EducationSection() {
  const { locale, t } = useI18n();
  const { heading, listLabel, present } = t.sections.education;
  return (
    <Section id="education" heading={heading}>
      <CredentialList
        items={educationContent[locale].entries}
        label={listLabel}
        presentLabel={present}
      />
    </Section>
  );
}
