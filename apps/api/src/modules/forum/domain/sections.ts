/** Forum sections are defined once in @workspace/forum-sections. */
export { SECTION_KEYS, SECTION_LABELS, isForumSection, sectionLabel, type ForumSection } from "@workspace/forum-sections";

export function excerpt(body: string, len = 180): string {
  const trimmed = body.replace(/\s+/g, " ").trim();
  if (trimmed.length <= len) return trimmed;
  return trimmed.slice(0, len - 1).trimEnd() + "…";
}
