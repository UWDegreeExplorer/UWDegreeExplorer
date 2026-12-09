/**
 * moderation module — Content reports and administrator moderation tools.
 *
 * User-facing slices (report-post, report-comment) live in ./features;
 * the admin console API lives in ./features/admin under /api/admin and is
 * guarded by `requireAdmin` (session-based, same login as the main site).
 *
 * Each file in ./features is one vertical slice (one use case = one endpoint).
 * Slices are mounted in order; keep static paths before parameterised ones.
 */
import { Router, type IRouter } from "express";
import reportPost from "./features/report-post";
import reportComment from "./features/report-comment";
import { createRequireAdmin } from "../../shared/http/auth";
import { isActiveAdministrator } from "../identity/public";
import adminGetStatsOverview from "./features/admin/get-stats-overview";
import adminGetSectionStats from "./features/admin/get-section-stats";
import adminGetDailyStats from "./features/admin/get-daily-stats";
import adminListActivity from "./features/admin/list-activity";
import adminListSections from "./features/admin/list-sections";
import adminListUsers from "./features/admin/list-users";
import adminGetUser from "./features/admin/get-user";
import adminBlockUser from "./features/admin/block-user";
import adminUnblockUser from "./features/admin/unblock-user";
import adminListPosts from "./features/admin/list-posts";
import adminGetPost from "./features/admin/get-post";
import adminDeletePost from "./features/admin/delete-post";
import adminHidePost from "./features/admin/hide-post";
import adminRestorePost from "./features/admin/restore-post";
import adminListComments from "./features/admin/list-comments";
import adminDeleteComment from "./features/admin/delete-comment";
import adminListReports from "./features/admin/list-reports";
import adminDismissReport from "./features/admin/dismiss-report";

export const moderationModule: IRouter = Router();

moderationModule.use(
  reportPost,
  reportComment,
);

moderationModule.use("/admin", createRequireAdmin(isActiveAdministrator));
moderationModule.use(
  adminGetStatsOverview,
  adminGetSectionStats,
  adminGetDailyStats,
  adminListActivity,
  adminListSections,
  adminListUsers,
  adminGetUser,
  adminBlockUser,
  adminUnblockUser,
  adminListPosts,
  adminGetPost,
  adminDeletePost,
  adminHidePost,
  adminRestorePost,
  adminListComments,
  adminDeleteComment,
  adminListReports,
  adminDismissReport,
);
