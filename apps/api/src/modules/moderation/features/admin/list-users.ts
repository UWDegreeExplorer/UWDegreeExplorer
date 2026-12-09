/** GET /admin/users — searchable, paged user list. */
import { Router, type IRouter } from "express";
import { z } from "zod";
import { db, usersTable } from "@workspace/db";
import { and, count, desc, eq, ilike, or, sql, type SQL } from "drizzle-orm";
import { serializeUsers } from "../../infrastructure/read-models/user-view";

const router: IRouter = Router();

const ListQuery = z.object({
  search: z.string().optional(),
  status: z.enum(["all", "active", "blocked"]).optional(),
  role: z.enum(["all", "admin", "moderator", "member"]).optional(),
  limit: z.coerce.number().int().min(1).max(200).optional(),
  offset: z.coerce.number().int().min(0).optional(),
});

interface UserQuery {
  search?: string;
  status?: "all" | "active" | "blocked";
  role?: "all" | "admin" | "moderator" | "member";
  limit?: number;
  offset?: number;
}

async function listUsers(q: UserQuery) {
  const filters: SQL[] = [];
  if (q.search?.trim()) {
    const term = `%${q.search.trim()}%`;
    filters.push(or(ilike(usersTable.username, term), ilike(usersTable.displayName, term), ilike(usersTable.email, term))!);
  }
  if (q.status && q.status !== "all") filters.push(eq(usersTable.status, q.status));
  if (q.role === "admin") filters.push(eq(usersTable.isAdmin, true));
  if (q.role === "member") filters.push(eq(usersTable.isAdmin, false));
  if (q.role === "moderator") filters.push(sql`false`);
  const where = filters.length ? and(...filters) : undefined;

  const users = await db.select().from(usersTable).where(where).orderBy(desc(usersTable.createdAt)).limit(q.limit ?? 50).offset(q.offset ?? 0);
  const [{ value: total }] = await db.select({ value: count() }).from(usersTable).where(where);
  return { items: await serializeUsers(users), total: Number(total) };
}

router.get("/admin/users", async (req, res) => {
  const q = ListQuery.safeParse(req.query);
  if (!q.success) {
    res.status(400).json({ message: q.error.message });
    return;
  }
  res.json(await listUsers(q.data));
});

export default router;
