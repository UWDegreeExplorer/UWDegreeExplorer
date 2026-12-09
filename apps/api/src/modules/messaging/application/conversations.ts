import { conversationsTable, conversationParticipantsTable } from "@workspace/db";
import { and, aliasedTable, eq } from "drizzle-orm";
import type { DbExecutor } from "../../../shared/events/event-bus";

/** Returns the existing 1-on-1 conversation id shared by two users, if any. */
export async function findDirectConversation(
  executor: DbExecutor,
  userA: number,
  userB: number,
): Promise<string | null> {
  const p1 = aliasedTable(conversationParticipantsTable, "p1");
  const p2 = aliasedTable(conversationParticipantsTable, "p2");

  const [existing] = await executor
    .select({ id: p1.conversationId })
    .from(p1)
    .innerJoin(p2, eq(p1.conversationId, p2.conversationId))
    .where(and(eq(p1.userId, userA), eq(p2.userId, userB)))
    .limit(1);

  return existing?.id ?? null;
}

/** Finds or creates a 1-on-1 conversation between two users inside the given executor/transaction. */
export async function findOrCreateDirectConversation(
  executor: DbExecutor,
  userA: number,
  userB: number,
): Promise<{ id: string; created: boolean }> {
  const existingId = await findDirectConversation(executor, userA, userB);
  if (existingId) {
    return { id: existingId, created: false };
  }

  const [conv] = await executor
    .insert(conversationsTable)
    .values({})
    .returning({ id: conversationsTable.id });

  await executor.insert(conversationParticipantsTable).values([
    { conversationId: conv.id, userId: userA },
    { conversationId: conv.id, userId: userB },
  ]);

  return { id: conv.id, created: true };
}
