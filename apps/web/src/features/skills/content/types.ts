export interface SkillGroup {
  /** Stable key shared by every locale; also used for DOM ids. */
  id: string;
  title: string;
  skills: readonly string[];
}

export interface SkillsContent {
  groups: readonly SkillGroup[];
}
