import { useI18n } from "../../i18n/index.ts";
import { Section } from "../../ui/index.ts";
import { SkillInventory } from "./components/index.ts";
import { skillsContent } from "./content/index.ts";

export function SkillsSection() {
  const { locale, t } = useI18n();
  const { heading, inventoryLabel } = t.sections.skills;
  return (
    <Section id="skills" heading={heading}>
      <SkillInventory groups={skillsContent[locale].groups} label={inventoryLabel} />
    </Section>
  );
}
