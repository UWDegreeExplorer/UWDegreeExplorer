import { Router, type IRouter } from "express";
import { db, postsTable } from "@workspace/db";
import { CreatePostBody } from "@workspace/api-zod";
import { findAccount } from "../../identity/public";
import { isForumSection } from "../domain/sections";
import { authorNameSnapshot as toAuthorNameSnapshot } from "../domain/author-display";
import { requireAuth, currentUserId } from "../../access/public";
import { parseBody } from "../../../shared/http/request";
import { badRequest } from "../../../shared/http/errors";

const router: IRouter = Router();

router.post("/posts", requireAuth, async (req, res) => {
  const userId = currentUserId(req);

  const input = parseBody(CreatePostBody, req, "Invalid post data");
  const { section, title, body, anonymous } = input;
  if (!isForumSection(section)) throw badRequest("Invalid section");

  const account = await findAccount(userId);
  const realName = account?.displayName ?? null;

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
