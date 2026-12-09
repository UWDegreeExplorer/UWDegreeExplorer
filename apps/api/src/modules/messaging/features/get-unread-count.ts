import { Router, type IRouter } from "express";
import { db, conversationParticipantsTable, messagesTable } from "@workspace/db";
import { eq, and, ne, sql } from "drizzle-orm";
import { currentUserId } from "../../access/public";

const router: IRouter = Router();

// 0. GET /unread-count - 获取总未读数 (Moved up for clarity)
router.get("/dm/unread-count", async (req, res) => {
  const userId = currentUserId(req);

  const [result] = await db
    .select({
      count: sql<number>`count(*)::int`,
    })
    .from(messagesTable)
    .innerJoin(
      conversationParticipantsTable,
      eq(messagesTable.conversationId, conversationParticipantsTable.conversationId)
    )
    .where(
      and(
        eq(conversationParticipantsTable.userId, userId),
        ne(messagesTable.senderId, userId),
        sql`${messagesTable.deletedAt} IS NULL`,
        sql`(${conversationParticipantsTable.lastReadAt} IS NULL OR ${messagesTable.createdAt} > ${conversationParticipantsTable.lastReadAt})`
      )
    );

  res.json({ count: result?.count || 0 });
});

export default router;
