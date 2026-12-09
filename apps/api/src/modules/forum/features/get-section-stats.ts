import { Router, type IRouter } from "express";
import { db, postsTable } from "@workspace/db";
import { sql, count } from "drizzle-orm";
import { logger } from "../../../shared/infrastructure/logger";

const router: IRouter = Router();

const SECTION_LABELS: Record<string, string> = {
  carpool: "Carpool",
  academic: "Academic",
  roommate: "Find Roommate",
  other: "Other",
};

// GET /api/stats/sections
// Returns post count + last activity time per section
router.get("/stats/sections", async (_req, res) => {
  try {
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

    const result = Object.keys(SECTION_LABELS).map((s) => {
      const row = bySection.get(s);
      return {
        section: s,
        label: SECTION_LABELS[s],
        postCount: row ? Number(row.postCount) : 0,
        lastActivityAt: row?.lastActivityAt ?? null,
      };
    });

    res.json(result);
  } catch (err) {
    logger.error({ err }, "stats/sections error");
    res.status(500).json({ message: "Internal server error" });
  }
});

export default router;
