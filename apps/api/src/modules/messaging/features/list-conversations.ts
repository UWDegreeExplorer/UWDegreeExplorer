import { Router, type IRouter } from "express";
import { db, conversationsTable, conversationParticipantsTable, messagesTable, usersTable } from "@workspace/db";
import { aliasedTable, and, desc, eq, isNull, ne, sql } from "drizzle-orm";
import { currentUserId } from "../../access/public";

const router: IRouter = Router();

/** The signed-in user's conversations, newest first, with the other person and the latest message. */
router.get("/dm/conversations", async (req, res) => {
  const userId = currentUserId(req);
  const me = conversationParticipantsTable;
  const other = aliasedTable(conversationParticipantsTable, "other_participants");
  const lastMessage = db
    .select({ body: messagesTable.body, createdAt: messagesTable.createdAt, senderId: messagesTable.senderId })
    .from(messagesTable)
    .where(and(eq(messagesTable.conversationId, conversationsTable.id), isNull(messagesTable.deletedAt)))
    .orderBy(desc(messagesTable.createdAt))
    .limit(1)
    .as("last_message");

  const rows = await db
    .select({
      id: conversationsTable.id,
      updatedAt: conversationsTable.updatedAt,
      otherUser: {
        id: usersTable.id,
        username: usersTable.username,
        displayName: usersTable.displayName,
        avatarUrl: usersTable.avatarUrl,
      },
      lastBody: lastMessage.body,
      lastCreatedAt: lastMessage.createdAt,
      lastSenderId: lastMessage.senderId,
      unreadCount: sql<number>`(
        SELECT count(*)::int FROM ${messagesTable} m
        WHERE m.conversation_id = ${conversationsTable.id}
          AND m.sender_id != ${userId}
          AND m.deleted_at IS NULL
          AND (${me.lastReadAt} IS NULL OR m.created_at > ${me.lastReadAt})
      )`,
    })
    .from(conversationsTable)
    .innerJoin(me, and(eq(me.conversationId, conversationsTable.id), eq(me.userId, userId)))
    .innerJoin(other, and(eq(other.conversationId, conversationsTable.id), ne(other.userId, userId)))
    .innerJoin(usersTable, eq(other.userId, usersTable.id))
    .leftJoinLateral(lastMessage, sql`true`)
    .orderBy(desc(conversationsTable.updatedAt));

  res.json(
    rows.map(({ lastBody, lastCreatedAt, lastSenderId, ...conversation }) => ({
      ...conversation,
      lastMessage: { body: lastBody, createdAt: lastCreatedAt, senderId: lastSenderId },
    })),
  );
});

export default router;
