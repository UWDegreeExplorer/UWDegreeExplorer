import { db, postsTable, commentsTable, reportsTable } from "@workspace/db";
import { count, sql } from "drizzle-orm";
import { roleOf } from "../../domain/moderation-policy";
import { countBy, type UserRow } from "./common";

export async function serializeUsers(users: UserRow[]) {
  const ids = users.map((u) => u.id);
  const [posts, comments, flags] = await Promise.all([
    countBy(postsTable.authorId, postsTable, ids),
    countBy(commentsTable.authorId, commentsTable, ids),
    ids.length
      ? db
          .select({ id: sql<number>`COALESCE(p.author_id, c.author_id)`, value: count() })
          .from(reportsTable)
          .leftJoin(sql`${postsTable} p`, sql`${reportsTable.targetType} = 'post' AND p.id = ${reportsTable.targetId}`)
          .leftJoin(sql`${commentsTable} c`, sql`${reportsTable.targetType} = 'comment' AND c.id = ${reportsTable.targetId}`)
          .where(sql`COALESCE(p.author_id, c.author_id) IN ${sql.raw(`(${ids.join(",")})`)}`)
          .groupBy(sql`COALESCE(p.author_id, c.author_id)`)
          .then((rows) => new Map(rows.map((r) => [Number(r.id), Number(r.value)])))
      : new Map<number, number>(),
  ]);
  return users.map((u) => ({
    id: u.id,
    name: u.displayName,
    handle: u.username,
    email: u.email,
    avatarUrl: u.avatarUrl,
    role: roleOf(u),
    status: u.status,
    joinedAt: u.createdAt.toISOString(),
    lastSeenAt: null as string | null,
    postCount: posts.get(u.id) ?? 0,
    commentCount: comments.get(u.id) ?? 0,
    flagCount: flags.get(u.id) ?? 0,
    blockedReason: u.blockedReason,
  }));
}

export async function serializeUser(u: UserRow) {
  return (await serializeUsers([u]))[0]!;
}
