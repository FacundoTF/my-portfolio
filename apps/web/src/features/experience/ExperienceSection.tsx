import { useI18n } from "../../i18n/index.ts";
import { Section } from "../../ui/index.ts";
import { QuestLog } from "./components/index.ts";
import { experienceContent } from "./content/index.ts";

export function ExperienceSection() {
  const { locale, t } = useI18n();
  const { heading, logLabel, present, techLabel } = t.sections.experience;
  return (
    <Section id="experience" heading={heading}>
      <QuestLog
        entries={experienceContent[locale].entries}
        label={logLabel}
        presentLabel={present}
        techLabel={techLabel}
      />
    </Section>
  );
}
