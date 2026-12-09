import { useState } from "react";

export type TypeFilter = "all" | "post" | "comment";
export type SortOrder = "newest" | "oldest";

/** Filter and sort state shared by the list views. */
export function useListControls() {
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  const [sortOrder, setSortOrder] = useState<SortOrder>("newest");
  return { typeFilter, setTypeFilter, sortOrder, setSortOrder };
}

interface ListItem {
  type?: string;
  title?: string;
  content?: string;
  createdAt?: string;
  likedAt?: string;
}

/** Applies the type filter, an optional client-side search, and the sort order. */
export function arrangeItems<T extends ListItem>(
  source: readonly T[],
  opts: { typeFilter: TypeFilter; sortOrder: SortOrder; search?: string; sortBy?: "createdAt" | "likedAt" },
): T[] {
  let items = [...source];
  if (opts.typeFilter !== "all") {
    items = items.filter((i) => i.type === opts.typeFilter || (i.type === undefined && opts.typeFilter === "post"));
  }
  if (opts.search?.trim()) {
    const s = opts.search.toLowerCase();
    items = items.filter((i) => i.title?.toLowerCase().includes(s) || i.content?.toLowerCase().includes(s));
  }
  const field = opts.sortBy ?? "createdAt";
  items.sort((a, b) => {
    const timeA = new Date(a[field] as string).getTime();
    const timeB = new Date(b[field] as string).getTime();
    return opts.sortOrder === "newest" ? timeB - timeA : timeA - timeB;
  });
  return items;
}
