/**
 * forum module — Posts, comments, likes, bookmarks, drafts and forum statistics.
 *
 * Each file in ./features is one vertical slice (one use case = one endpoint).
 * Slices are mounted in order; keep static paths before parameterised ones.
 */
import { Router, type IRouter } from "express";
import togglePostLike from "./features/toggle-post-like";
import toggleCommentLike from "./features/toggle-comment-like";
import listMyLikes from "./features/list-my-likes";
import listBookmarks from "./features/list-bookmarks";
import listMyActivity from "./features/list-my-activity";
import listPosts from "./features/list-posts";
import createPost from "./features/create-post";
import getPost from "./features/get-post";
import deletePost from "./features/delete-post";
import createComment from "./features/create-comment";
import toggleBookmark from "./features/toggle-bookmark";
import deleteComment from "./features/delete-comment";
import getSectionStats from "./features/get-section-stats";
import getRecentActivity from "./features/get-recent-activity";
import listDrafts from "./features/list-drafts";
import saveDraft from "./features/save-draft";
import deleteDraft from "./features/delete-draft";

export const forumModule: IRouter = Router();

forumModule.use(
  togglePostLike,
  toggleCommentLike,
  listMyLikes,
  listBookmarks,
  listMyActivity,
  listPosts,
  createPost,
  getPost,
  deletePost,
  createComment,
  toggleBookmark,
  deleteComment,
  getSectionStats,
  getRecentActivity,
  listDrafts,
  saveDraft,
  deleteDraft,
);
