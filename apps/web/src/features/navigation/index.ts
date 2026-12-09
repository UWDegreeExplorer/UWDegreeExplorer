/** navigation — the app shell: header, section rail, list pane and layouts. */
export { Header } from "./Header";
export { SectionRail } from "./SectionRail";
export { ListPane } from "./ListPane";
export { DesktopShell, TabletShell, MobileShell, type ShellContent } from "./ShellLayouts";
export { PERSONAL_SECTIONS, TOOL_PAGES, SECTION_ROUTES } from "./sections";
export { useSectionNavigation } from "./useSectionNavigation";
export { useBreakpoint } from "./useBreakpoint";
