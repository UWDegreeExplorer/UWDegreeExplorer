import { Router, type IRouter } from "express";
import { db, conversationsTable, conversationParticipantsTable, messagesTable, usersTable } from "@workspace/db";
import { eq, and, ne, desc, sql, aliasedTable } from "drizzle-orm";
import { currentUserId } from "../../access/public";

const router: IRouter = Router();

// 1. GET /conversations - 获取当前用户会话列表
router.get("/dm/conversations", async (req, res) => {
  const userId = currentUserId(req);

  // We want to find all conversations the user is in,
  // and for each, get the information of the OTHER participant.
  const otherParticipants = aliasedTable(conversationParticipantsTable, "other_participants");

  const results = await db
    .select({
      id: conversationsTable.id,
      updatedAt: conversationsTable.updatedAt,
      otherUser: {
        id: usersTable.id,
        username: usersTable.username,
        displayName: usersTable.displayName,
        avatarUrl: usersTable.avatarUrl,
      },
      lastMessage: {
        body: sql<string>`(
          SELECT body FROM ${messagesTable} 
          WHERE conversation_id = ${conversationsTable.id} 
          AND deleted_at IS NULL 
          ORDER BY created_at DESC LIMIT 1
        )`,
        createdAt: sql<Date>`(
          SELECT created_at FROM ${messagesTable} 
          WHERE conversation_id = ${conversationsTable.id} 
          AND deleted_at IS NULL 
          ORDER BY created_at DESC LIMIT 1
        )`,
        senderId: sql<number>`(
          SELECT sender_id FROM ${messagesTable} 
          WHERE conversation_id = ${conversationsTable.id} 
          AND deleted_at IS NULL 
          ORDER BY created_at DESC LIMIT 1
        )`,
      },
      unreadCount: sql<number>`(
        SELECT count(*)::int FROM ${messagesTable} m
        WHERE m.conversation_id = ${conversationsTable.id}
        AND m.sender_id != ${userId}
        AND m.deleted_at IS NULL
        AND (
          ${conversationParticipantsTable.lastReadAt} IS NULL 
          OR m.created_at > ${conversationParticipantsTable.lastReadAt}
        )
      )`,
    })
    .from(conversationsTable)
    .innerJoin(
      conversationParticipantsTable,
      eq(conversationsTable.id, conversationParticipantsTable.conversationId)
    )
    .innerJoin(
      otherParticipants,
      and(
        eq(conversationsTable.id, otherParticipants.conversationId),
        ne(otherParticipants.userId, userId)
      )
    )
    .innerJoin(usersTable, eq(otherParticipants.userId, usersTable.id))
    .where(eq(conversationParticipantsTable.userId, userId))
    .orderBy(desc(conversationsTable.updatedAt));

  res.json(results);
});

export default router;
