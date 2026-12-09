import { postsTable, usersTable } from "@workspace/db";
import type { Viewer } from "../../access/public";
import { listedAuthorName, visibleAuthorId } from "../domain/author-display";
import { excerpt } from "../domain/sections";
import { postEngagementCounts, postIsBookmarkedBy, postIsLikedBy } from "./post-counters";

/**
 * Columns of a post as it appears in a list (feed, bookmarks). Select them
 * from `postsTable` left-joined with `usersTable` on the author.
 */
export const postSummaryColumns = (viewerId: number | undefined) => ({
  id: postsTable.id,
  title: postsTable.title,
  section: postsTable.section,
  body: postsTable.body,
  authorId: postsTable.authorId,
  isAnonymous: postsTable.isAnonymous,
  authorName: usersTable.displayName,
  isStudentVerified: usersTable.isStudentVerified,
  authorNameSnapshot: postsTable.authorNameSnapshot,
  createdAt: postsTable.createdAt,
  lastActivityAt: postsTable.lastActivityAt,
  ...postEngagementCounts(),
  isBookmarked: postIsBookmarkedBy(viewerId),
  isLiked: postIsLikedBy(viewerId),
});

interface PostSummaryRow {
  id: number;
  title: string;
  section: string;
  body: string;
  authorId: number | null;
  isAnonymous: boolean;
  authorName: string | null;
  isStudentVerified: boolean | null;
  authorNameSnapshot: string | null;
  createdAt: Date;
  lastActivityAt: Date;
  commentCount: number;
  bookmarkCount: number;
  likeCount: number;
  isBookmarked: boolean;
  isLiked: boolean;
}

/**
 * The list representation of a post; `excerptLength: 0` leaves the excerpt empty.
 */
export function toPostSummary(row: PostSummaryRow, viewer: Viewer | null, excerptLength: number) {
  const { body, ...rest } = row;
  return {
    ...rest,
    authorId: visibleAuthorId(row, viewer),
    authorName: listedAuthorName(row),
    excerpt: excerptLength > 0 ? excerpt(body, excerptLength) : "",
    isBookmarked: Boolean(row.isBookmarked),
    isLiked: Boolean(row.isLiked),
    isStudentVerified: Boolean(row.isStudentVerified),
    createdAt: row.createdAt.toISOString(),
    lastActivityAt: row.lastActivityAt.toISOString(),
  };
}
