import { Car, GraduationCap, Home as HomeIcon, Layers } from "lucide-react";
import type { Section } from "@workspace/api-client-react";

export type SectionFilter = Section | "all" | "my-posts" | "messages" | "inbox" | "bookmarks" | "likes" | "drafts" | "settings" | "courses" | "degree" | "degree-audit" | "calendar" | "workload" | "grades" | "breadth";

export { SECTION_LABELS } from "@workspace/forum-sections";

export const SECTION_ICONS: Record<Section, any> = {
  carpool: Car,
  academic: GraduationCap,
  roommate: HomeIcon,
  other: Layers,
};
