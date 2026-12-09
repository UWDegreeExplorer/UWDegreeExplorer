import { Router, type IRouter } from "express";
import { db, postsTable, usersTable } from "@workspace/db";
import { removePost } from "../domain/post-removal";
import { eq } from "drizzle-orm";

const router: IRouter = Router();

router.delete("/posts/:id", async (req, res) => {
  const userId = req.session.userId;
  if (!userId) {
    res.status(401).json({ message: "Unauthorized" });
    return;
  }

  const id = parseInt(req.params.id);
  const [post] = await db
    .select()
    .from(postsTable)
    .where(eq(postsTable.id, id))
    .limit(1);

  if (!post) {
    res.status(404).json({ message: "Post not found" });
    return;
  }

  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, userId))
    .limit(1);

  if (post.authorId !== userId && !user?.isAdmin) {
    res.status(403).json({ message: "Forbidden" });
    return;
  }

  await removePost(db, id);

  res.json({ message: "Post deleted" });
});

export default router;
