/**
 * What each section of the app shows and where it lives. The shell layouts
 * (desktop / tablet / mobile) read this table instead of each listing the
 * sections themselves.
 */
import type { ComponentType, ReactNode } from "react";
import { Bookmark, FileEdit, FileText, Heart, Inbox, MessageSquare } from "lucide-react";
import type { SectionFilter } from "@/lib/constants";
import { SettingsPane } from "@/features/identity";
import { CourseExplorer, BreadthConstellation } from "@/features/catalog";
import { DegreeAuditor } from "@/features/degree";
import { MakeCalendar } from "@/features/schedule";
import { WorkloadCalculator } from "@/features/workload";
import { GradeCalculator } from "@/features/grades";

/** A section that fills the whole content area with one tool. */
export interface ToolPage {
  Component: ComponentType;
  /** "auto" scrolls the page; "hidden" lets the tool manage its own scrolling. */
  overflow: "auto" | "hidden";
}

export const TOOL_PAGES: Partial<Record<SectionFilter, ToolPage>> = {
  settings: { Component: SettingsPane, overflow: "hidden" },
  courses: { Component: CourseExplorer, overflow: "auto" },
  degree: { Component: DegreeAuditor, overflow: "auto" },
  calendar: { Component: MakeCalendar, overflow: "auto" },
  workload: { Component: WorkloadCalculator, overflow: "auto" },
  grades: { Component: GradeCalculator, overflow: "auto" },
  breadth: { Component: BreadthConstellation, overflow: "hidden" },
};

/** Sections that only make sense when signed in. */
export const PERSONAL_SECTIONS: Partial<Record<SectionFilter, { title: string; icon: ReactNode }>> = {
  messages: { title: "Messages", icon: <MessageSquare size={48} className="text-primary/20" /> },
  "my-posts": { title: "My Activity", icon: <FileText size={48} className="text-primary/20" /> },
  bookmarks: { title: "Bookmarks", icon: <Bookmark size={48} className="text-primary/20" /> },
  likes: { title: "Likes", icon: <Heart size={48} className="text-primary/20" /> },
  drafts: { title: "Drafts", icon: <FileEdit size={48} className="text-primary/20" /> },
  inbox: { title: "Inbox", icon: <Inbox size={48} className="text-primary/20" /> },
};

/** Sections with their own URL; the rest live on "/". */
export const SECTION_ROUTES: Partial<Record<SectionFilter, string>> = {
  settings: "/settings",
  bookmarks: "/bookmarks",
  "my-posts": "/activity",
  likes: "/likes",
  courses: "/courses",
  degree: "/degree",
  calendar: "/calendar",
  workload: "/workload",
  grades: "/grades",
  breadth: "/breadth",
};

export function sectionForRoute(path: string): SectionFilter | null {
  const match = Object.entries(SECTION_ROUTES).find(([, route]) => route === path);
  return match ? (match[0] as SectionFilter) : null;
}
