import { Router, type IRouter } from "express";
import { db, conversationsTable, conversationParticipantsTable, usersTable } from "@workspace/db";
import { eq, and, ne, aliasedTable } from "drizzle-orm";
import { checkParticipation } from "../application/participation";
import { currentUserId } from "../../access/public";
import { notFound } from "../../../shared/http/errors";

const router: IRouter = Router();

// 2.5 GET /conversations/:id - 获取单个会话详情 (用于 Header)
router.get("/dm/conversations/:id", async (req, res) => {
  const userId = currentUserId(req);
  const { id } = req.params;

  const isParticipant = await checkParticipation(userId, id);
  if (!isParticipant) throw notFound("Conversation not found");

  const otherParticipants = aliasedTable(conversationParticipantsTable, "other_participants");

  const [result] = await db
    .select({
      id: conversationsTable.id,
      otherUser: {
        id: usersTable.id,
        username: usersTable.username,
        displayName: usersTable.displayName,
        avatarUrl: usersTable.avatarUrl,
      },
    })
    .from(conversationsTable)
    .innerJoin(
      otherParticipants,
      and(
        eq(conversationsTable.id, otherParticipants.conversationId),
        ne(otherParticipants.userId, userId)
      )
    )
    .innerJoin(usersTable, eq(otherParticipants.userId, usersTable.id))
    .where(eq(conversationsTable.id, id))
    .limit(1);

  res.json(result);
});

export default router;
