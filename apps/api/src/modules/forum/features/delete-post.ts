import { Router, type IRouter } from "express";
import { db, postsTable } from "@workspace/db";
import { removePost } from "../application/post-removal";
import { eq } from "drizzle-orm";
import { canRemoveContent } from "../domain/content-visibility";
import { requireAuth, currentUserId, currentViewer } from "../../access/public";
import { idParam } from "../../../shared/http/request";
import { forbidden, notFound } from "../../../shared/http/errors";

const router: IRouter = Router();

router.delete("/posts/:id", requireAuth, async (req, res) => {
  const userId = currentUserId(req);

  const id = idParam(req, "id", "Invalid post ID");

  const [post] = await db
    .select()
    .from(postsTable)
    .where(eq(postsTable.id, id))
    .limit(1);

  if (!post) throw notFound("Post not found");

  if (!canRemoveContent(post, currentViewer(req))) throw forbidden("Forbidden");

  await db.transaction((tx) => removePost(tx, id));

  res.json({ message: "Post deleted" });
});

export default router;
