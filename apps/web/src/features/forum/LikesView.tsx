import { useMemo } from "react";
import { useListMyLikes } from "@workspace/api-client-react";
import { excerpt } from "@/lib/utils";
import { ListPanel } from "@/components/list/ListPanel";
import { FeedItemList, type FeedRowItem } from "./list/FeedItemList";
import { arrangeItems } from "./list/list-controls";
import type { ListViewProps } from "./list/types";

/** Posts and comments the signed-in user liked, most recently liked first. */
export function LikesView({ selectedId, onSelect, search, onSearchChange }: ListViewProps) {
  const { data, isLoading, isFetching } = useListMyLikes();

  const items = useMemo(() => {
    const posts = (data?.posts || []).map((p: any) => ({ ...p, type: "post" }));
    const comments = (data?.comments || []).map((c: any) => ({
      ...c,
      type: "comment",
      title: `Reply: ${excerpt(c.body, 40)}`,
      content: c.body, // Map body to content for consistent rendering
    }));
    return arrangeItems<FeedRowItem & { likedAt?: string }>([...posts, ...comments], {
      typeFilter: "all",
      sortOrder: "newest",
      sortBy: "likedAt",
    });
  }, [data]);

  return (
    <ListPanel
      title={null}
      search={search}
      onSearchChange={onSearchChange}
      isLoading={isLoading}
      isFetching={isFetching}
      itemCount={items.length}
    >
      <FeedItemList items={items} selectedId={selectedId} onSelect={onSelect} />
    </ListPanel>
  );
}
