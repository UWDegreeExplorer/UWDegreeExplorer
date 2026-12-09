import { useMemo } from "react";
import { useListBookmarks } from "@workspace/api-client-react";
import { ListPanel } from "@/components/list/ListPanel";
import { FeedItemList } from "./list/FeedItemList";
import { arrangeItems, useListControls } from "./list/list-controls";
import type { ListViewProps } from "./list/types";

/** Posts the signed-in user bookmarked. Search and type filtering run in the browser. */
export function BookmarksView({ selectedId, onSelect, search, onSearchChange }: ListViewProps) {
  const { typeFilter, setTypeFilter, sortOrder, setSortOrder } = useListControls();
  const { data, isLoading, isFetching } = useListBookmarks();

  const items = useMemo(
    () => arrangeItems(data ?? [], { typeFilter, sortOrder, search }),
    [data, typeFilter, sortOrder, search],
  );

  return (
    <ListPanel
      title="Bookmarks"
      search={search}
      onSearchChange={onSearchChange}
      toolbar={{ typeFilter: { value: typeFilter, onChange: setTypeFilter }, sortOrder, onSortChange: setSortOrder }}
      isLoading={isLoading}
      isFetching={isFetching}
      itemCount={items.length}
    >
      <FeedItemList items={items} selectedId={selectedId} onSelect={onSelect} />
    </ListPanel>
  );
}
