/** GET /admin/activity — recent sign-ups, posts and comments. */
import { Router, type IRouter } from "express";
import { db, usersTable, postsTable, commentsTable } from "@workspace/db";
import { desc, eq } from "drizzle-orm";
import { type UserRow } from "../../infrastructure/read-models/common";

const router: IRouter = Router();

/** Recent sign-ups, posts and comments, newest first. */
async function recentActivity(limit = 20) {
  const [users, posts, comments] = await Promise.all([
    db.select().from(usersTable).orderBy(desc(usersTable.createdAt)).limit(limit),
    db.select({ post: postsTable, author: usersTable }).from(postsTable).leftJoin(usersTable, eq(usersTable.id, postsTable.authorId)).orderBy(desc(postsTable.createdAt)).limit(limit),
    db
      .select({ comment: commentsTable, author: usersTable, section: postsTable.section })
      .from(commentsTable)
      .innerJoin(postsTable, eq(postsTable.id, commentsTable.postId))
      .leftJoin(usersTable, eq(usersTable.id, commentsTable.authorId))
      .orderBy(desc(commentsTable.createdAt))
      .limit(limit),
  ]);
  const name = (anon: boolean, u: UserRow | null) => (anon ? "Anonymous" : (u?.displayName ?? "Deleted User"));
  const events = [
    ...users.map((u) => ({ type: "user_signup", actorName: u.displayName, actorAvatar: u.avatarUrl, message: `${u.displayName} joined`, section: null, targetId: u.id, createdAt: u.createdAt })),
    ...posts.map(({ post, author }) => ({ type: "post_created", actorName: name(post.isAnonymous, author), actorAvatar: post.isAnonymous ? null : (author?.avatarUrl ?? null), message: `posted "${post.title}"`, section: post.section, targetId: post.id, createdAt: post.createdAt })),
    ...comments.map(({ comment, author, section }) => ({ type: "comment_created", actorName: name(comment.isAnonymous, author), actorAvatar: comment.isAnonymous ? null : (author?.avatarUrl ?? null), message: "commented on a post", section, targetId: comment.postId, createdAt: comment.createdAt })),
  ]
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .slice(0, limit);
  return events.map((e, i) => ({ id: i + 1, ...e, createdAt: e.createdAt.toISOString() }));
}

router.get("/admin/activity", async (req, res) => {
  const limit = Math.min(Number(req.query.limit) || 20, 100);
  res.json(await recentActivity(limit));
});

export default router;
