import type { Section } from "@workspace/api-client-react";
import type { SectionFilter } from "@/lib/constants";
import { FeedView, MyActivityView, BookmarksView, LikesView, DraftsView } from "@/features/forum";
import { InboxView } from "@/features/notifications";

/** Picks the list view for the section chosen in the rail. */
export function ListPane({
  section,
  onSelectConversation,
  ...props
}: {
  section: SectionFilter;
  selectedId: number | null;
  onSelect: (id: number, commentId?: number) => void;
  onSelectConversation?: (id: string) => void;
  search: string;
  onSearchChange: (val: string) => void;
}) {
  switch (section) {
    case "inbox":
      return <InboxView {...props} onSelectConversation={onSelectConversation} />;
    case "my-posts":
      return <MyActivityView {...props} />;
    case "bookmarks":
      return <BookmarksView {...props} />;
    case "likes":
      return <LikesView {...props} />;
    case "drafts":
      return <DraftsView {...props} />;
    default:
      return <FeedView {...props} section={section as Section | "all"} />;
  }
}
