import { bookmarksTable, commentsTable, likesTable, postsTable } from "@workspace/db";
import { sql } from "drizzle-orm";

export const postCommentCount = () =>
  sql<number>`(SELECT COUNT(*) FROM ${commentsTable} WHERE post_id = ${postsTable.id})`.mapWith(Number);

export const postBookmarkCount = () =>
  sql<number>`(SELECT COUNT(*) FROM ${bookmarksTable} WHERE post_id = ${postsTable.id})`.mapWith(Number);

export const postLikeCount = () =>
  sql<number>`(SELECT COUNT(*) FROM ${likesTable} WHERE post_id = ${postsTable.id})`.mapWith(Number);

/** Common count columns shared across forum list and activity queries. */
export const postEngagementCounts = () => ({
  commentCount: postCommentCount(),
  bookmarkCount: postBookmarkCount(),
  likeCount: postLikeCount(),
});

export const postIsBookmarkedBy = (userId: number | undefined) =>
  userId
    ? sql<boolean>`EXISTS(SELECT 1 FROM ${bookmarksTable} WHERE post_id = ${postsTable.id} AND user_id = ${userId})`
    : sql<boolean>`false`;

export const postIsLikedBy = (userId: number | undefined) =>
  userId
    ? sql<boolean>`EXISTS(SELECT 1 FROM ${likesTable} WHERE post_id = ${postsTable.id} AND user_id = ${userId})`
    : sql<boolean>`false`;

export const commentLikeCount = () =>
  sql<number>`(SELECT COUNT(*) FROM ${likesTable} WHERE comment_id = ${commentsTable.id})`.mapWith(Number);

export const commentIsLikedBy = (userId: number | undefined) =>
  userId
    ? sql<boolean>`EXISTS(SELECT 1 FROM ${likesTable} WHERE comment_id = ${commentsTable.id} AND user_id = ${userId})`
    : sql<boolean>`false`;
