/**
 * notifications module — In-app notification inbox.
 *
 * Each file in ./features is one vertical slice (one use case = one endpoint).
 * Slices are mounted in order; keep static paths before parameterised ones.
 */
import { Router, type IRouter } from "express";
import "./subscriptions";
import getUnreadCount from "./features/get-unread-count";
import listNotifications from "./features/list-notifications";
import markRead from "./features/mark-read";
import markAllRead from "./features/mark-all-read";

export const notificationsModule: IRouter = Router();

notificationsModule.use(
  getUnreadCount,
  listNotifications,
  markRead,
  markAllRead,
);
