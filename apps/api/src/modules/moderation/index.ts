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
import "./subscriptions";
import reportPost from "./features/report-post";
import reportComment from "./features/report-comment";
import { requireAdmin } from "../../shared/http/auth";
import adminDashboard from "./features/admin/dashboard";
import adminUsers from "./features/admin/users";
import adminPosts from "./features/admin/posts";
import adminComments from "./features/admin/comments";
import adminReports from "./features/admin/reports";

export const moderationModule: IRouter = Router();

moderationModule.use(
  reportPost,
  reportComment,
);

moderationModule.use("/admin", requireAdmin);
moderationModule.use(adminDashboard, adminUsers, adminPosts, adminComments, adminReports);
