import { db } from "@workspace/db";
import { degreeRequirements } from "@workspace/db/schema";
import { eq, inArray } from "drizzle-orm";
import type { Program } from "@workspace/planner-engine/degree-audit";
import type { ProgramRepository } from "../domain/ports";

const toProgram = (row: typeof degreeRequirements.$inferSelect): Program => ({
  slug: row.slug,
  label: row.label,
  checklistFile: row.checklistFile ?? null,
  rules: row.rules as Program["rules"],
});

export const drizzleProgramRepository: ProgramRepository = {
  async list() {
    return db
      .select({ slug: degreeRequirements.slug, label: degreeRequirements.label })
      .from(degreeRequirements)
      .orderBy(degreeRequirements.label);
  },
  async findBySlug(slug) {
    const [row] = await db.select().from(degreeRequirements).where(eq(degreeRequirements.slug, slug)).limit(1);
    return row ? toProgram(row) : null;
  },
  async findBySlugs(slugs) {
    const rows = await db.select().from(degreeRequirements).where(inArray(degreeRequirements.slug, slugs));
    return rows.map(toProgram);
  },
};
