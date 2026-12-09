import { Router, type IRouter } from "express";
import { db, postsTable } from "@workspace/db";
import { removePost } from "../application/post-removal";
import { eq } from "drizzle-orm";
import { canRemoveContent } from "../domain/content-visibility";
import { isAdministrator } from "../../identity/public";
import { requireAuth, currentUserId } from "../../../shared/http/auth";

const router: IRouter = Router();

router.delete("/posts/:id", requireAuth, async (req, res) => {
  const userId = currentUserId(req);

  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ message: "Invalid post ID" });
    return;
  }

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

  await db.transaction((tx) => removePost(tx, id));

  res.json({ message: "Post deleted" });
});

export default router;
