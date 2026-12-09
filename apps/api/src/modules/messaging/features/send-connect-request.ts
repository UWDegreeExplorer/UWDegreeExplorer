import { Router, type IRouter } from "express";
import { db, conversationParticipantsTable, usersTable, postsTable, commentsTable, connectRequestsTable, notificationsTable } from "@workspace/db";
import { eq, and, sql, aliasedTable, or } from "drizzle-orm";
import { z } from "zod";

const router: IRouter = Router();

// 2.1 POST /connect-requests - 发起连接请求 (匿名)
const CreateConnectRequestSchema = z.object({
  sourcePostId: z.number(),
  sourceCommentId: z.number().optional(),
});

router.post("/dm/connect-requests", async (req, res) => {
  const userId = req.session.userId!;
  const parsed = CreateConnectRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ message: "Invalid request parameters" });
    return;
  }

  const { sourcePostId, sourceCommentId } = parsed.data;

  // 1. Find target user from post/comment
  let targetUserId: number | null = null;
  let isAnonymous = false;
  let postTitle = "";

  if (sourceCommentId) {
    const [comment] = await db
      .select({ 
        authorId: commentsTable.authorId, 
        isAnonymous: commentsTable.isAnonymous,
        postTitle: postsTable.title 
      })
      .from(commentsTable)
      .innerJoin(postsTable, eq(commentsTable.postId, postsTable.id))
      .where(and(eq(commentsTable.id, sourceCommentId), eq(commentsTable.postId, sourcePostId)))
      .limit(1);
    
    if (comment) {
      targetUserId = comment.authorId;
      isAnonymous = !!comment.isAnonymous;
      postTitle = comment.postTitle;
    }
  } else {
    const [post] = await db
      .select({ authorId: postsTable.authorId, isAnonymous: postsTable.isAnonymous, title: postsTable.title })
      .from(postsTable)
      .where(eq(postsTable.id, sourcePostId))
      .limit(1);
    
    if (post) {
      targetUserId = post.authorId;
      isAnonymous = !!post.isAnonymous;
      postTitle = post.title;
    }
  }

  if (!targetUserId || !isAnonymous) {
    res.status(400).json({ message: "This content is not anonymous or author not found" });
    return;
  }

  if (targetUserId === userId) {
    res.status(400).json({ message: "You cannot connect with yourself" });
    return;
  }

  // Check if target is blocked
  const [targetUser] = await db
    .select({ status: usersTable.status })
    .from(usersTable)
    .where(eq(usersTable.id, targetUserId))
    .limit(1);

  if (targetUser?.status === "blocked") {
    res.status(403).json({ message: "Target user is blocked" });
    return;
  }

  // Check if a conversation already exists between the two users
  const p1 = aliasedTable(conversationParticipantsTable, "p1");
  const p2 = aliasedTable(conversationParticipantsTable, "p2");

  const [existingConversation] = await db
    .select({ id: p1.conversationId })
    .from(p1)
    .innerJoin(p2, eq(p1.conversationId, p2.conversationId))
    .where(and(eq(p1.userId, userId), eq(p2.userId, targetUserId)))
    .limit(1);

  if (existingConversation) {
    res.json({ status: "connected", conversationId: existingConversation.id });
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

    await tx.insert(notificationsTable).values({
      userId: targetUserId!,
      actorId: userId,
      type: "connect_request",
      postId: sourcePostId,
      postTitle: postTitle,
      actorName: "Someone", // Keep it generic
      connectRequestId: request.id,
    });

    return request.id;
  });

  res.status(201).json({ id: requestId, status: "pending" });
});

export default router;
