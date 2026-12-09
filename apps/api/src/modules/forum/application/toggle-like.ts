import { db, likesTable } from "@workspace/db";
import { and, eq } from "drizzle-orm";

export async function toggleLike(
  userId: number,
  target: { type: "post"; id: number } | { type: "comment"; id: number },
): Promise<{ liked: boolean }> {
  const targetCondition =
    target.type === "post"
      ? eq(likesTable.postId, target.id)
      : eq(likesTable.commentId, target.id);

  const [existing] = await db
    .select({ id: likesTable.id })
    .from(likesTable)
    .where(and(targetCondition, eq(likesTable.userId, userId)))
    .limit(1);

  if (existing) {
    await db.delete(likesTable).where(and(targetCondition, eq(likesTable.userId, userId)));
    return { liked: false };
  }

  await db.insert(likesTable).values(
    target.type === "post"
      ? { postId: target.id, userId }
      : { commentId: target.id, userId },
  );
  return { liked: true };
}
