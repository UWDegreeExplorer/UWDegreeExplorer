import { Router, type IRouter } from "express";
import { db, postsTable, commentsTable, usersTable, bookmarksTable, likesTable, postViewsTable } from "@workspace/db";
import { eq, sql, and } from "drizzle-orm";

const router: IRouter = Router();

router.get("/posts/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isFinite(id)) {
    res.status(404).json({ message: "Post not found" });
    return;
  }

  const sessionUserId = req.session.userId ?? null;

  let viewerIsAdmin = false;
  if (sessionUserId) {
    const [viewer] = await db
      .select({ isAdmin: usersTable.isAdmin })
      .from(usersTable)
      .where(eq(usersTable.id, sessionUserId))
      .limit(1);
    viewerIsAdmin = viewer?.isAdmin ?? false;
  }

  const [postData] = await db
    .select({
      post: postsTable,
      isStudentVerified: usersTable.isStudentVerified,
    })
    .from(postsTable)
    .leftJoin(usersTable, eq(postsTable.authorId, usersTable.id))
    .where(eq(postsTable.id, id))
    .limit(1);
  const post = postData ? { ...postData.post, isStudentVerified: postData.isStudentVerified } : null;

  if (!post || (post.status === "hidden" && !viewerIsAdmin && post.authorId !== sessionUserId)) {
    res.status(404).json({ message: "Post not found" });
    return;
  }

  if (sessionUserId) {
    await db
      .insert(postViewsTable)
      .values({ userId: sessionUserId, postId: id, viewedAt: new Date() })
      .onConflictDoUpdate({
        target: [postViewsTable.userId, postViewsTable.postId],
        set: { viewedAt: new Date() },
      });
  }

  const commentsData = await db
    .select({
      comment: commentsTable,
      isStudentVerified: usersTable.isStudentVerified,
      likeCount: sql<number>`(SELECT COUNT(*) FROM ${likesTable} WHERE comment_id = ${commentsTable.id})`,
      isLiked: sql<boolean>`CASE WHEN ${likesTable.id} IS NOT NULL THEN TRUE ELSE FALSE END`,
    })
    .from(commentsTable)
    .leftJoin(usersTable, eq(commentsTable.authorId, usersTable.id))
    .leftJoin(likesTable, and(
      eq(likesTable.commentId, commentsTable.id),
      eq(likesTable.userId, sessionUserId || -1)
    ))
    .where(and(eq(commentsTable.postId, id), sql`${commentsTable.status} != 'hidden'`))
    .orderBy(commentsTable.createdAt);

  const comments = commentsData.map(c => ({ 
    ...c.comment, 
    isStudentVerified: c.isStudentVerified,
    likeCount: Number(c.likeCount),
    isLiked: Boolean(c.isLiked)
  }));

  const canDelete =
    viewerIsAdmin ||
    (sessionUserId != null && post.authorId === sessionUserId);

  const userId = req.session.userId;
  const [data] = await db
    .select({
      bookmarkCount: sql<number>`CAST((SELECT COUNT(*) FROM ${bookmarksTable} WHERE post_id = ${postsTable.id}) AS INTEGER)`,
      isBookmarked: sql<boolean>`CASE WHEN ${bookmarksTable.id} IS NOT NULL THEN TRUE ELSE FALSE END`,
      likeCount: sql<number>`CAST((SELECT COUNT(*) FROM ${likesTable} WHERE post_id = ${postsTable.id}) AS INTEGER)`,
      isLiked: sql<boolean>`CASE WHEN ${likesTable.id} IS NOT NULL THEN TRUE ELSE FALSE END`,
    })
    .from(postsTable)
    .leftJoin(bookmarksTable, and(
      eq(bookmarksTable.postId, postsTable.id),
      eq(bookmarksTable.userId, userId || -1)
    ))
    .leftJoin(likesTable, and(
      eq(likesTable.postId, postsTable.id),
      eq(likesTable.userId, userId || -1)
    ))
    .where(eq(postsTable.id, id))
    .limit(1);

  // Explicitly ensure boolean and number types
  const finalMetadata = {
    bookmarkCount: Number(data?.bookmarkCount ?? 0),
    isBookmarked: Boolean(data?.isBookmarked),
    likeCount: Number(data?.likeCount ?? 0),
    isLiked: Boolean(data?.isLiked),
  };

  res.json({
    post: {
      ...post,
      ...finalMetadata,
      authorId: (post.isAnonymous && post.authorId !== sessionUserId && !viewerIsAdmin) ? null : post.authorId,
      authorName: post.isAnonymous ? "Anonymous" : (post.authorId ? post.authorNameSnapshot : "Deleted User"),
      createdAt: post.createdAt.toISOString(),
      canDelete,
    },
    comments: comments.map((c: any) => ({
      ...c,
      authorId: (c.isAnonymous && c.authorId !== sessionUserId && !viewerIsAdmin) ? null : c.authorId,
      authorName: c.isAnonymous ? "Anonymous" : (c.authorId ? c.authorNameSnapshot : "Deleted User"),
      createdAt: c.createdAt.toISOString(),
    })),
  });
});

export default router;
