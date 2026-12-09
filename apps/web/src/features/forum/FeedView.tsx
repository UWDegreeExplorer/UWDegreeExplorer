import { useMemo } from "react";
import { useListPosts, type Section } from "@workspace/api-client-react";
import { SECTION_LABELS } from "@/lib/constants";
import { ListPanel } from "@/components/list/ListPanel";
import { FeedItemList } from "./list/FeedItemList";
import { arrangeItems, useListControls } from "./list/list-controls";
import type { ListViewProps } from "./list/types";

/** All discussions, or one forum section. Search runs on the server. */
export function FeedView({ section, selectedId, onSelect, search, onSearchChange }: ListViewProps & { section: Section | "all" }) {
  const { typeFilter, sortOrder, setSortOrder } = useListControls();
  const { data: posts, isLoading, isFetching } = useListPosts({
    section: section === "all" ? undefined : section,
    search: search.trim() || undefined,
  });

  const items = useMemo(() => arrangeItems(posts ?? [], { typeFilter, sortOrder }), [posts, typeFilter, sortOrder]);

  return (
    <ListPanel
      title={section === "all" ? "All Discussions" : SECTION_LABELS[section]}
      search={search}
      onSearchChange={onSearchChange}
      toolbar={{ sortOrder, onSortChange: setSortOrder }}
      isLoading={isLoading}
      isFetching={isFetching}
      itemCount={items.length}
    >
      <FeedItemList items={items} selectedId={selectedId} onSelect={onSelect} />
    </ListPanel>
  );
}
