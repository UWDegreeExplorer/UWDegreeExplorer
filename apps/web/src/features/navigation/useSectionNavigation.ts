import { useEffect, useState } from "react";
import { useLocation, useRoute } from "wouter";
import type { SectionFilter } from "@/lib/constants";
import { SECTION_ROUTES, sectionForRoute } from "./sections";

/**
 * The active section, kept in step with the URL: sections with a route
 * navigate to it; the others return to "/" when leaving a routed page.
 */
export function useSectionNavigation() {
  const [location, setLocation] = useLocation();
  const [matchPost, params] = useRoute<{ id: string }>("/post/:id");
  const selectedPostId = matchPost && params?.id ? Number(params.id) : null;
  const [activeSection, setActiveSection] = useState<SectionFilter>("all");

  useEffect(() => {
    const routed = sectionForRoute(location);
    if (routed) setActiveSection(routed);
  }, [location]);

  const selectSection = (section: SectionFilter) => {
    setActiveSection(section);
    const route = SECTION_ROUTES[section];
    if (route) setLocation(route);
    else if (section !== "messages" && (matchPost || sectionForRoute(location))) setLocation("/");
  };

  const selectPost = (id: number, commentId?: number) => {
    setLocation(commentId ? `/post/${id}?commentId=${commentId}` : `/post/${id}`);
  };

  return {
    activeSection,
    setActiveSection,
    selectSection,
    selectedPostId,
    selectPost,
    goHome: () => setLocation("/"),
  };
}
