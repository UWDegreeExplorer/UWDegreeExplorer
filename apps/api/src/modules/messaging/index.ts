/**
 * messaging module — Direct messages and anonymous connect requests. All endpoints require a session.
 *
 * Each file in ./features is one vertical slice (one use case = one endpoint).
 * Slices are mounted in order; keep static paths before parameterised ones.
 */
import { Router, type IRouter } from "express";
import { requireAuth } from "../../shared/http/auth";
import getUnreadCount from "./features/get-unread-count";
import listConversations from "./features/list-conversations";
import openConversation from "./features/open-conversation";
import sendConnectRequest from "./features/send-connect-request";
import acceptConnectRequest from "./features/accept-connect-request";
import declineConnectRequest from "./features/decline-connect-request";
import getConversation from "./features/get-conversation";
import listMessages from "./features/list-messages";
import sendMessage from "./features/send-message";
import markConversationRead from "./features/mark-conversation-read";

export const messagingModule: IRouter = Router();

messagingModule.use("/dm", requireAuth);

messagingModule.use(
  getUnreadCount,
  listConversations,
  openConversation,
  sendConnectRequest,
  acceptConnectRequest,
  declineConnectRequest,
  getConversation,
  listMessages,
  sendMessage,
  markConversationRead,
);
