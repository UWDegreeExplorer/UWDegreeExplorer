/**
 * The forum's sections: the one list the API, the web app and the admin
 * console all read. The keys must match the `Section` enum in
 * packages/api-spec/openapi.yaml (apps/api checks this in a test).
 */
export const FORUM_SECTIONS = [
  { key: "carpool", label: "Carpool" },
  { key: "academic", label: "Academic" },
  { key: "roommate", label: "Find Roommate" },
  { key: "other", label: "Other" },
] as const;

export type ForumSection = (typeof FORUM_SECTIONS)[number]["key"];

/** Section keys in display order. */
export const SECTION_KEYS: readonly ForumSection[] = FORUM_SECTIONS.map((s) => s.key);

export const SECTION_LABELS = Object.fromEntries(FORUM_SECTIONS.map((s) => [s.key, s.label])) as Record<
  ForumSection,
  string
>;

export function isForumSection(value: string): value is ForumSection {
  return (SECTION_KEYS as readonly string[]).includes(value);
}

/** The label for a stored section key; unknown keys are shown as they are. */
export function sectionLabel(key: string): string {
  return isForumSection(key) ? SECTION_LABELS[key] : key;
}
