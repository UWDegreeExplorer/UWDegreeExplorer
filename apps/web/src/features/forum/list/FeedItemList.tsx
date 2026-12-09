import {
  useGetCurrentUser,
  type Section,
  getListPostsQueryKey,
  getListMyActivityQueryKey,
  getListBookmarksQueryKey,
  getListMyLikesQueryKey,
  getGetPostQueryKey,
  togglePostLike,
  toggleCommentLike,
  toggleBookmark,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import { MessageSquare, Bookmark, Heart } from "lucide-react";
import { motion } from "framer-motion";
import { SECTION_LABELS } from "@/lib/constants";
import { relTime, excerpt } from "@/lib/utils";
import { VerifiedBadge } from "@/components/VerifiedBadge";
import { EmptyState } from "@/components/list/EmptyState";

/** A post or comment as the list views render it. */
export interface FeedRowItem {
  id: number;
  postId?: number;
  type?: string;
  section?: string;
  title?: string;
  excerpt?: string;
  content?: string;
  createdAt: string;
  isAnonymous?: boolean;
  authorName?: string | null;
  isStudentVerified?: boolean;
  commentCount?: number;
  likeCount?: number;
  bookmarkCount?: number;
  isLiked?: boolean;
  isBookmarked?: boolean;
}

/** Like and bookmark toggles shared by every list. */
function useFeedItemActions() {
  const { data: currentUserData } = useGetCurrentUser();
  const currentUser = currentUserData?.user;
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const handleLike = async (e: React.MouseEvent, id: number, type: "post" | "comment" = "post") => {
    e.stopPropagation();
    if (!currentUser) {
      toast({ title: "Please sign in", description: "You need to be logged in to like items." });
      return;
    }

    try {
      await (type === "post" ? togglePostLike(id) : toggleCommentLike(id));

      // Broad invalidation to catch all lists
      queryClient.invalidateQueries({ queryKey: getListPostsQueryKey() });
      queryClient.invalidateQueries({ queryKey: getListMyActivityQueryKey() });
      queryClient.invalidateQueries({ queryKey: getListBookmarksQueryKey() });
      queryClient.invalidateQueries({ queryKey: getListMyLikesQueryKey() });
      queryClient.invalidateQueries({ queryKey: getGetPostQueryKey(id) });
    } catch (err: any) {
      toast({ variant: "destructive", title: "Error", description: err.message });
    }
  };

  const handleBookmark = async (e: React.MouseEvent, id: number) => {
    e.stopPropagation();
    if (!currentUser) {
      toast({ title: "Please sign in", description: "You need to be logged in to bookmark items." });
      return;
    }
    try {
      await toggleBookmark(id);
      queryClient.invalidateQueries({ queryKey: getListPostsQueryKey() });
      queryClient.invalidateQueries({ queryKey: getListBookmarksQueryKey() });
    } catch (err: any) {
      toast({ variant: "destructive", title: "Error", description: err.message });
    }
  };

  return { handleLike, handleBookmark };
}

export function FeedItemList({
  items,
  selectedId,
  onSelect,
  ownAnonymousLabel,
  emptyMessage = "No matching results found",
}: {
  items: FeedRowItem[];
  selectedId: number | null;
  onSelect: (id: number) => void;
  /** Shown instead of the author name on the viewer's own anonymous content (My Activity). */
  ownAnonymousLabel?: string;
  emptyMessage?: string;
}) {
  const { handleLike, handleBookmark } = useFeedItemActions();

  return (
    <ul className="divide-y divide-border">
      {items.map((p) => {
        const isActive = p.id === selectedId;
        const isPost = p.type === "post" || p.type === undefined;
        const postId = isPost ? p.id : p.postId!;

        return (
          <li key={`${p.type || "post"}-${p.id}`}>
            <button
              onClick={() => onSelect(postId)}
              className={[
                "w-full text-left px-6 py-4 transition-colors",
                isActive
                  ? "bg-primary/5 border-l-2 border-l-primary -ml-px"
                  : "hover:bg-accent/50 border-l-2 border-l-transparent -ml-px",
              ].join(" ")}
            >
              <div className="flex items-center gap-2 mb-1.5">
                <Badge variant="outline" className="text-[10px] uppercase font-bold tracking-tight">
                  {p.type && p.type !== "post" ? p.type : SECTION_LABELS[p.section as Section]}
                </Badge>
                {p.isAnonymous && <Badge variant="secondary" className="text-[10px] px-1.5 py-0">Anonymous</Badge>}
                <span className="text-[11px] text-muted-foreground ml-auto">{relTime(p.createdAt)}</span>
              </div>
              <h3 className="font-serif text-[15px] font-semibold leading-tight text-foreground group-hover:text-primary transition-colors mb-1.5">
                {p.title}
              </h3>
              <p className="text-sm text-muted-foreground line-clamp-2 leading-relaxed mb-3">
                {p.excerpt || excerpt(p.content || "", 120)}
              </p>
              <div className="flex items-center justify-between mt-auto">
                <div className="flex items-center gap-3 text-muted-foreground">
                  <div className="flex items-center gap-1.5">
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span className="text-xs font-medium">{p.commentCount ?? 0}</span>
                  </div>

                  <motion.button
                    whileTap={{ scale: 0.8 }}
                    onClick={(e) => handleLike(e, p.id, p.type === "comment" ? "comment" : "post")}
                    className={["flex items-center gap-1.5 transition-colors", p.isLiked ? "text-red-500" : "hover:text-red-500"].join(" ")}
                  >
                    <motion.div animate={p.isLiked ? { scale: [1, 1.4, 1] } : { scale: 1 }} transition={{ duration: 0.3 }}>
                      <Heart className={["w-3.5 h-3.5", p.isLiked ? "fill-current" : ""].join(" ")} />
                    </motion.div>
                    <span className="text-xs font-medium">{p.likeCount ?? 0}</span>
                  </motion.button>

                  <motion.button
                    whileTap={{ scale: 0.8 }}
                    onClick={(e) => handleBookmark(e, p.id)}
                    className={["flex items-center gap-1.5 transition-colors", p.isBookmarked ? "text-primary" : "hover:text-primary"].join(" ")}
                  >
                    <motion.div animate={p.isBookmarked ? { scale: [1, 1.4, 1] } : { scale: 1 }} transition={{ duration: 0.3 }}>
                      <Bookmark className={["w-3.5 h-3.5", p.isBookmarked ? "fill-current" : ""].join(" ")} />
                    </motion.div>
                    <span className="text-xs font-medium">{p.bookmarkCount ?? 0}</span>
                  </motion.button>
                </div>
                <span className="text-[11px] font-medium text-muted-foreground/70 text-right flex items-center gap-1 justify-end truncate max-w-[150px]">
                  by {p.isAnonymous && ownAnonymousLabel ? ownAnonymousLabel : p.authorName}
                  {p.isStudentVerified && !p.isAnonymous && <VerifiedBadge className="w-3 h-3" />}
                </span>
              </div>
            </button>
          </li>
        );
      })}
      {items.length === 0 && <EmptyState message={emptyMessage} />}
    </ul>
  );
}
