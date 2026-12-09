/** GET /admin/posts — searchable, filterable post list. */
import { Router, type IRouter } from "express";
import { z } from "zod";
import { db, usersTable, postsTable, commentsTable, reportsTable, likesTable } from "@workspace/db";
import { and, count, desc, asc, eq, ilike, or, sql, type SQL } from "drizzle-orm";
import { flaggedPostIds } from "../../infrastructure/read-models/common";
import { serializePosts } from "../../infrastructure/read-models/post-view";

const router: IRouter = Router();

const ListQuery = z.object({
  search: z.string().optional(),
  section: z.string().optional(),
  status: z.enum(["all", "visible", "hidden", "flagged"]).optional(),
  sort: z.enum(["newest", "oldest", "most_commented", "most_liked", "most_reported"]).optional(),
  limit: z.coerce.number().int().min(1).max(200).optional(),
  offset: z.coerce.number().int().min(0).optional(),
});

interface PostQuery {
  search?: string;
  section?: string;
  status?: "all" | "visible" | "hidden" | "flagged";
  sort?: "newest" | "oldest" | "most_commented" | "most_liked" | "most_reported";
  limit?: number;
  offset?: number;
}

async function listPosts(q: PostQuery) {
  const filters: SQL[] = [];
  if (q.search?.trim()) {
    const term = `%${q.search.trim()}%`;
    filters.push(or(ilike(postsTable.title, term), ilike(postsTable.body, term))!);
  }
  if (q.section) filters.push(eq(postsTable.section, q.section));
  if (q.status === "hidden") filters.push(eq(postsTable.status, "hidden"));
  if (q.status === "visible") filters.push(and(eq(postsTable.status, "visible"), sql`${postsTable.id} NOT IN ${flaggedPostIds}`)!);
  if (q.status === "flagged") filters.push(and(eq(postsTable.status, "visible"), sql`${postsTable.id} IN ${flaggedPostIds}`)!);
  const where = filters.length ? and(...filters) : undefined;

  const order = {
    oldest: asc(postsTable.createdAt),
    most_commented: desc(sql`(SELECT COUNT(*) FROM ${commentsTable} WHERE post_id = ${postsTable.id} AND status = 'visible')`),
    most_liked: desc(sql`(SELECT COUNT(*) FROM ${likesTable} WHERE post_id = ${postsTable.id})`),
    most_reported: desc(sql`(SELECT COUNT(*) FROM ${reportsTable} WHERE target_type = 'post' AND target_id = ${postsTable.id} AND status = 'pending')`),
    newest: desc(postsTable.createdAt),
  }[q.sort ?? "newest"];

  const rows = await db
    .select({ post: postsTable, author: usersTable })
    .from(postsTable)
    .leftJoin(usersTable, eq(usersTable.id, postsTable.authorId))
    .where(where)
    .orderBy(order, desc(postsTable.id))
    .limit(q.limit ?? 50)
    .offset(q.offset ?? 0);
  const [{ value: total }] = await db.select({ value: count() }).from(postsTable).where(where);
  return { items: await serializePosts(rows), total: Number(total) };
}

router.get("/admin/posts", async (req, res) => {
  const q = ListQuery.safeParse(req.query);
  if (!q.success) {
    res.status(400).json({ message: q.error.message });
    return;
  }
  res.json(await listPosts(q.data));
});

export default router;
