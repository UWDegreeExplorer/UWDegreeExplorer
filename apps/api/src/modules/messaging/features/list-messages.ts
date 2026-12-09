import { Router, type IRouter } from "express";
import { db, messagesTable } from "@workspace/db";
import { eq, and, desc, sql, lt } from "drizzle-orm";
import { checkParticipation } from "../application/participation";
import { currentUserId } from "../../access/public";
import { notFound } from "../../../shared/http/errors";

const router: IRouter = Router();

// 3. GET /conversations/:id/messages - 获取消息列表
router.get("/dm/conversations/:id/messages", async (req, res) => {
  const userId = currentUserId(req);
  const { id } = req.params;
  const cursor = req.query.cursor as string | undefined;
  const limit = Math.min(parseInt(req.query.limit as string) || 20, 50);

  const isParticipant = await checkParticipation(userId, id);
  if (!isParticipant) throw notFound("Conversation not found");

  const filters = [
    eq(messagesTable.conversationId, id),
    sql`${messagesTable.deletedAt} IS NULL`
  ];
  
  if (cursor) {
    filters.push(lt(messagesTable.createdAt, new Date(cursor)));
  }

  const messages = await db
    .select()
    .from(messagesTable)
    .where(and(...filters))
    .orderBy(desc(messagesTable.createdAt))
    .limit(limit);

  const nextCursor = messages.length === limit ? messages[messages.length - 1].createdAt.toISOString() : null;

  res.json({
    messages: messages.reverse(), // Return in chronological order
    nextCursor
  });
});

export default router;
