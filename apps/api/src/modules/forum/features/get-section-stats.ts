import { Router, type IRouter } from "express";
import { db, postsTable } from "@workspace/db";
import { sql, count } from "drizzle-orm";
import { SECTION_KEYS, sectionLabel } from "../domain/sections";

const router: IRouter = Router();

// GET /api/stats/sections
// Returns post count + last activity time per section
router.get("/stats/sections", async (_req, res) => {
  const rows = await db
    .select({
      section: postsTable.section,
      postCount: count(postsTable.id),
      lastActivityAt: sql<string | null>`max(${postsTable.lastActivityAt})`,
    })
    .from(postsTable)
    .groupBy(postsTable.section);

  // Build a map so we can fill in zero-count sections
  const bySection = new Map(rows.map((r) => [r.section, r]));

  const result = SECTION_KEYS.map((s) => {
    const row = bySection.get(s);
    return {
      section: s,
      label: sectionLabel(s),
      postCount: row ? Number(row.postCount) : 0,
      lastActivityAt: row?.lastActivityAt ?? null,
    };
  });

  res.json(result);
});

export default router;
