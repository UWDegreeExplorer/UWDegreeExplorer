import { Router, type IRouter } from "express";
import { db, connectRequestsTable } from "@workspace/db";
import { findPostAuthorship, findCommentAuthorship } from "../../forum/public";
import { findAccount } from "../../identity/public";
import { publish } from "../../../shared/events/event-bus";
import { eq, and, sql } from "drizzle-orm";
import { z } from "zod";
import { findDirectConversation } from "../application/conversations";
import { currentUserId } from "../../access/public";
import { parseBody } from "../../../shared/http/request";
import { badRequest, forbidden } from "../../../shared/http/errors";

const router: IRouter = Router();

// 2.1 POST /connect-requests - 发起连接请求 (匿名)
const CreateConnectRequestSchema = z.object({
  sourcePostId: z.number(),
  sourceCommentId: z.number().optional(),
});

router.post("/dm/connect-requests", async (req, res) => {
  const userId = currentUserId(req);
  const input = parseBody(CreateConnectRequestSchema, req, "Invalid request parameters");

  const { sourcePostId, sourceCommentId } = input;

  // 1. Find target user from post/comment
  const source = sourceCommentId
    ? await findCommentAuthorship(sourceCommentId, sourcePostId)
    : await findPostAuthorship(sourcePostId);
  const targetUserId = source?.authorId ?? null;
  const isAnonymous = source?.isAnonymous ?? false;
  const postTitle = source?.postTitle ?? "";

  if (!targetUserId || !isAnonymous) throw badRequest("This content is not anonymous or author not found");

  if (targetUserId === userId) throw badRequest("You cannot connect with yourself");

  // Check if target is blocked
  const targetUser = await findAccount(targetUserId);
  if (targetUser?.status === "blocked") throw forbidden("Target user is blocked");

  // Check if a conversation already exists between the two users
  const existingConversationId = await findDirectConversation(db, userId, targetUserId);
  if (existingConversationId) {
    res.json({ status: "connected", conversationId: existingConversationId });
    return;
  }

  // Check for existing pending request
  const [existing] = await db
    .select()
    .from(connectRequestsTable)
    .where(and(
      eq(connectRequestsTable.requesterId, userId),
      eq(connectRequestsTable.targetUserId, targetUserId),
      eq(connectRequestsTable.sourcePostId, sourcePostId),
      sourceCommentId ? eq(connectRequestsTable.sourceCommentId, sourceCommentId) : sql`${connectRequestsTable.sourceCommentId} IS NULL`,
      eq(connectRequestsTable.status, "pending")
    ))
    .limit(1);

  if (existing) {
    res.json({ id: existing.id, status: existing.status });
    return;
  }

  // Create request and notification
  const requestId = await db.transaction(async (tx) => {
    const [request] = await tx
      .insert(connectRequestsTable)
      .values({
        requesterId: userId,
        targetUserId: targetUserId!,
        sourcePostId,
        sourceCommentId: sourceCommentId || null,
        status: "pending",
      })
      .returning({ id: connectRequestsTable.id });

    await publish(
      "messaging.connect-request-sent",
      { connectRequestId: request.id, requesterId: userId, targetUserId: targetUserId!, postId: sourcePostId, postTitle },
      { db: tx },
    );

    return request.id;
  });

  res.status(201).json({ id: requestId, status: "pending" });
});

export default router;
