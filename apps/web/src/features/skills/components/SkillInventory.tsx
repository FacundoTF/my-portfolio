import { PixelCard, PixelTagList, Reveal } from "../../../ui/index.ts";
import type { SkillGroup } from "../content/types.ts";
import "./SkillInventory.css";

interface SkillInventoryProps {
  groups: readonly SkillGroup[];
  label: string;
}

/** RPG-style inventory: one framed bag per skill group, items as slots. */
export function SkillInventory({ groups, label }: SkillInventoryProps) {
  return (
    // biome-ignore lint/a11y/useSemanticElements: a labelled group of lists, not a form fieldset.
    <div role="group" aria-label={label} className="skill-inventory">
      {groups.map((group, index) => {
        const headingId = `skills-group-${group.id}`;
        return (
          <Reveal key={group.id} delay={Math.min(index, 3) * 0.1}>
            <PixelCard className="skill-bag">
              <h3 id={headingId}>{group.title}</h3>
              <PixelTagList
                items={group.skills}
                labelledBy={headingId}
                className="skill-bag__slots"
              />
            </PixelCard>
          </Reveal>
        );
      })}
    </div>
  );
}
