import { Router, type IRouter } from "express";
import { db, postsTable } from "@workspace/db";
import { removePost } from "../application/post-removal";
import { eq } from "drizzle-orm";
import { canRemoveContent } from "../domain/content-visibility";
import { isAdministrator } from "../../identity/public";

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

  if (!canRemoveContent(post, { id: userId, isAdmin: await isAdministrator(userId) })) {
    res.status(403).json({ message: "Forbidden" });
    return;
  }

  await removePost(db, id);

  res.json({ message: "Post deleted" });
});

export default router;
