import { Router, type IRouter } from "express";
import { db, postsTable, commentsTable, usersTable, bookmarksTable, likesTable } from "@workspace/db";
import { eq, desc, sql, and } from "drizzle-orm";
import { ListPostsQueryParams } from "@workspace/api-zod";
import { listedAuthorName } from "../domain/author-display";
import { visiblePosts } from "../infrastructure/visibility-filters";

const router: IRouter = Router();

router.get("/posts", async (req, res) => {
  const parsed = ListPostsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ message: "Invalid query parameters" });
    return;
  }
  const { section, search, authorId } = parsed.data;

  const filters = [visiblePosts()];
  if (section) filters.push(eq(postsTable.section, section));
  if (authorId) filters.push(eq(postsTable.authorId, Number(authorId)));
  if (search && search.trim().length > 0) {
    const term = `%${search.trim()}%`;
    filters.push(
      sql`(${postsTable.title} ILIKE ${term} OR ${postsTable.body} ILIKE ${term})`,
    );
  }

  const userId = req.session.userId;

  const rows = await db
    .select({
      id: postsTable.id,
      title: postsTable.title,
      section: postsTable.section,
      authorId: postsTable.authorId,
      isAnonymous: postsTable.isAnonymous,
      authorName: usersTable.displayName,
      isStudentVerified: usersTable.isStudentVerified,
      authorNameSnapshot: postsTable.authorNameSnapshot,
      createdAt: postsTable.createdAt,
      lastActivityAt: postsTable.lastActivityAt,
      commentCount: sql<number>`(SELECT COUNT(*) FROM ${commentsTable} WHERE post_id = ${postsTable.id})`,
      bookmarkCount: sql<number>`(SELECT COUNT(*) FROM ${bookmarksTable} WHERE post_id = ${postsTable.id})`,
      isBookmarked: sql<boolean>`CASE WHEN ${bookmarksTable.id} IS NOT NULL THEN TRUE ELSE FALSE END`,
      likeCount: sql<number>`(SELECT COUNT(*) FROM ${likesTable} WHERE post_id = ${postsTable.id})`,
      isLiked: sql<boolean>`CASE WHEN ${likesTable.id} IS NOT NULL THEN TRUE ELSE FALSE END`,
    })
    .from(postsTable)
    .leftJoin(usersTable, eq(postsTable.authorId, usersTable.id))
    .leftJoin(bookmarksTable, and(
      eq(bookmarksTable.postId, postsTable.id),
      eq(bookmarksTable.userId, userId || -1)
    ))
    .leftJoin(likesTable, and(
      eq(likesTable.postId, postsTable.id),
      eq(likesTable.userId, userId || -1)
    ))
    .where(filters.length > 0 ? and(...filters) : undefined)
    .orderBy(desc(postsTable.lastActivityAt));

  res.json(
    rows.map((r) => {
      const isOwner = userId && r.authorId === userId;
      return {
        ...r,
        authorId: (r.isAnonymous && !isOwner) ? null : r.authorId,
        authorName: listedAuthorName(r),
        excerpt: "",
        commentCount: Number(r.commentCount),
        bookmarkCount: Number(r.bookmarkCount),
        isBookmarked: Boolean(r.isBookmarked),
        likeCount: Number(r.likeCount),
        isLiked: Boolean(r.isLiked),
        isStudentVerified: Boolean(r.isStudentVerified),
        createdAt: r.createdAt.toISOString(),
        lastActivityAt: r.lastActivityAt.toISOString(),
      };
    }),
  );
});

export default router;
