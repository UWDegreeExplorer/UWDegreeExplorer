import { Router, type IRouter } from "express";
import { db, postsTable, usersTable } from "@workspace/db";
import { eq, desc, sql, and } from "drizzle-orm";
import { ListPostsQueryParams } from "@workspace/api-zod";
import { visiblePosts } from "../infrastructure/visibility-filters";
import { postSummaryColumns, toPostSummary } from "../infrastructure/post-summary";
import { optionalViewer } from "../../access/public";
import { parseQuery } from "../../../shared/http/request";

const router: IRouter = Router();

router.get("/posts", async (req, res) => {
  const params = parseQuery(ListPostsQueryParams, req, "Invalid query parameters");
  const { section, search, authorId } = params;

  const filters = [visiblePosts()];
  if (section) filters.push(eq(postsTable.section, section));
  if (authorId) filters.push(eq(postsTable.authorId, Number(authorId)));
  if (search && search.trim().length > 0) {
    const term = `%${search.trim()}%`;
    filters.push(
      sql`(${postsTable.title} ILIKE ${term} OR ${postsTable.body} ILIKE ${term})`,
    );
  }

  const viewer = optionalViewer(req);

  const rows = await db
    .select(postSummaryColumns(viewer?.id))
    .from(postsTable)
    .leftJoin(usersTable, eq(postsTable.authorId, usersTable.id))
    .where(and(...filters))
    .orderBy(desc(postsTable.lastActivityAt));

  res.json(rows.map((r) => toPostSummary(r, viewer, 0)));
});

export default router;
