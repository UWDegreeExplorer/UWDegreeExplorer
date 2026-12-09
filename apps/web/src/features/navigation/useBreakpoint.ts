import { useEffect, useState } from "react";

export type Breakpoint = "mobile" | "tablet" | "desktop";

const DESKTOP = "(min-width: 1024px)";
const TABLET = "(min-width: 640px) and (max-width: 1023px)";

function current(): Breakpoint {
  if (typeof window === "undefined") return "desktop";
  if (window.matchMedia(DESKTOP).matches) return "desktop";
  if (window.matchMedia(TABLET).matches) return "tablet";
  return "mobile";
}

export function useBreakpoint(): Breakpoint {
  const [breakpoint, setBreakpoint] = useState<Breakpoint>(current);
  useEffect(() => {
    const queries = [window.matchMedia(DESKTOP), window.matchMedia(TABLET)];
    const update = () => setBreakpoint(current());
    queries.forEach((q) => q.addEventListener("change", update));
    return () => queries.forEach((q) => q.removeEventListener("change", update));
  }, []);
  return breakpoint;
}
