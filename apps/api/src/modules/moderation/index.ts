/**
 * moderation module — Content reports and administrator moderation tools.
 *
 * Each file in ./features is one vertical slice (one use case = one endpoint).
 * Slices are mounted in order; keep static paths before parameterised ones.
 */
import { Router, type IRouter } from "express";
import "./subscriptions";
import reportPost from "./features/report-post";
import reportComment from "./features/report-comment";

export const moderationModule: IRouter = Router();

moderationModule.use(
  reportPost,
  reportComment,
);
