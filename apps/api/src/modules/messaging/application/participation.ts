import { db, conversationParticipantsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";

// Helper to check if user is in conversation
export async function checkParticipation(userId: number, conversationId: string) {
  const [participation] = await db
    .select()
    .from(conversationParticipantsTable)
    .where(
      and(
        eq(conversationParticipantsTable.conversationId, conversationId),
        eq(conversationParticipantsTable.userId, userId)
      )
    )
    .limit(1);
  return !!participation;
}
