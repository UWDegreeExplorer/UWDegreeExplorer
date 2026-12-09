import { db, likesTable } from "@workspace/db";
import { and, eq } from "drizzle-orm";

/** Removes the like if there is one, otherwise adds it. */
export async function toggleLike(
  userId: number,
  target: { type: "post"; id: number } | { type: "comment"; id: number },
): Promise<{ liked: boolean }> {
  const targetCondition =
    target.type === "post" ? eq(likesTable.postId, target.id) : eq(likesTable.commentId, target.id);

  const removed = await db
    .delete(likesTable)
    .where(and(targetCondition, eq(likesTable.userId, userId)))
    .returning({ id: likesTable.id });
  if (removed.length > 0) return { liked: false };

  // A double click can race here; the unique (user, target) index keeps one row.
  await db
    .insert(likesTable)
    .values(target.type === "post" ? { postId: target.id, userId } : { commentId: target.id, userId })
    .onConflictDoNothing();
  return { liked: true };
}
