import { Router, type IRouter } from "express";
import { db, conversationParticipantsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { checkParticipation } from "../application/participation";
import { currentUserId } from "../../access/public";
import { notFound } from "../../../shared/http/errors";

const router: IRouter = Router();

// 5. POST /conversations/:id/read - 标记已读
router.post("/dm/conversations/:id/read", async (req, res) => {
  const userId = currentUserId(req);
  const { id } = req.params;

  const isParticipant = await checkParticipation(userId, id);
  if (!isParticipant) throw notFound("Conversation not found");

  await db
    .update(conversationParticipantsTable)
    .set({ lastReadAt: new Date() })
    .where(
      and(
        eq(conversationParticipantsTable.conversationId, id),
        eq(conversationParticipantsTable.userId, userId)
      )
    );

  res.json({ ok: true });
});

export default router;
