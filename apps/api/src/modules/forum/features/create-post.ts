import { Router, type IRouter } from "express";
import { db, postsTable, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { CreatePostBody } from "@workspace/api-zod";
import { isValidSection } from "../domain/sections";
import { authorNameSnapshot as toAuthorNameSnapshot } from "../domain/author-display";

const router: IRouter = Router();

router.post("/posts", async (req, res) => {
  const userId = req.session.userId;
  if (!userId) {
    res.status(401).json({ message: "Only logged-in users can create posts" });
    return;
  }

  const parsed = CreatePostBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ message: "Invalid post data" });
    return;
  }
  const { section, title, body, anonymous } = parsed.data;
  if (!isValidSection(section)) {
    res.status(400).json({ message: "Invalid section" });
    return;
  }

  let realName: string | null = null;
  if (userId) {
    const [u] = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.id, userId))
      .limit(1);
    realName = u?.displayName ?? null;
  }

  const authorNameSnapshot = toAuthorNameSnapshot(anonymous, realName);
  const effectiveAnonymous = !!anonymous;

  const [post] = await db
    .insert(postsTable)
    .values({
      section,
      title,
      body,
      authorId: userId,
      authorNameSnapshot,
      isAnonymous: effectiveAnonymous,
    })
    .returning();

  if (!post) {
    res.status(500).json({ message: "Failed to create post" });
    return;
  }

  res.json({
    id: post.id,
    section: post.section,
    title: post.title,
    body: post.body,
    authorName: post.authorNameSnapshot,
    isAnonymous: post.isAnonymous,
    createdAt: post.createdAt.toISOString(),
  });
});

export default router;
