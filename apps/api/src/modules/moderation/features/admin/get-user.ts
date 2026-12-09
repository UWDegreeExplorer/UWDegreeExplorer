/** GET /admin/users/:id — a user with their recent posts and comments. */
import { Router, type IRouter } from "express";
import { db, usersTable, postsTable, commentsTable } from "@workspace/db";
import { desc, eq } from "drizzle-orm";
import { serializeUser } from "../../infrastructure/read-models/user-view";
import { serializePosts } from "../../infrastructure/read-models/post-view";
import { listComments } from "../../infrastructure/read-models/comment-view";
import { idParam } from "../../../../shared/http/request";
import { notFound } from "../../../../shared/http/errors";

const router: IRouter = Router();

async function getUserDetail(id: number) {
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, id));
  if (!user) return null;
  const postRows = await db
    .select({ post: postsTable, author: usersTable })
    .from(postsTable)
    .leftJoin(usersTable, eq(usersTable.id, postsTable.authorId))
    .where(eq(postsTable.authorId, id))
    .orderBy(desc(postsTable.createdAt))
    .limit(10);
  const commentIds = await db
    .select({ id: commentsTable.id })
    .from(commentsTable)
    .where(eq(commentsTable.authorId, id))
    .orderBy(desc(commentsTable.createdAt))
    .limit(10);
  const comments = commentIds.length
    ? (await listComments({ status: "all", limit: 500 })).items.filter((c) => commentIds.some((x) => x.id === c.id))
    : [];
  return { user: await serializeUser(user), recentPosts: await serializePosts(postRows), recentComments: comments };
}

router.get("/admin/users/:id", async (req, res) => {
  const detail = await getUserDetail(idParam(req));
  if (!detail) throw notFound("User not found");
  res.json(detail);
});

export default router;
