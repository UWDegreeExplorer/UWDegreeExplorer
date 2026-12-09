import { Router, type IRouter } from "express";
import { logger } from "../../../shared/infrastructure/logger";
import { db } from "@workspace/db";
import { courses, subjectBreadth, degreeRequirements, communicationList } from "@workspace/db/schema";
import { eq, or, and, inArray } from "drizzle-orm";
import { DegreeEngine } from "../domain/degree-engine";

const router: IRouter = Router();

/**
 * POST /planner/audit
 * Evaluates a student transcript against a specific degree program.
 */
router.post("/planner/audit", async (req, res) => {
  const { programSlugs, transcriptText, assignments, options } = req.body;
  
  if (!programSlugs || !Array.isArray(programSlugs) || programSlugs.length === 0 || !transcriptText) {
    return res.status(400).json({ error: "Missing programSlugs or transcriptText" });
  }

  try {
    const rows = await db.select().from(degreeRequirements).where(inArray(degreeRequirements.slug, programSlugs));
    if (rows.length === 0) return res.status(404).json({ error: "No matching programs found" });

    // 1. Process transcript text to get subject/catalog list
    const studentCourses: string[] = [];
    const lines = transcriptText.split('\n');
    for (const line of lines) {
        const match = line.match(/([A-Z]{2,})\s*(\d+[A-Z]*)/);
        if (match) studentCourses.push(`${match[1]} ${match[2]}`);
    }

    // 2. Resolve courses from DB
    const resolvedCourses = await Promise.all(studentCourses.map(async (c) => {
        const [sub, cat] = c.split(' ');
        const [courseRes] = await db.select({
            units: courses.units,
            category: subjectBreadth.category
        }).from(courses)
          .leftJoin(subjectBreadth, eq(courses.subjectCode, subjectBreadth.subjectCode))
          .where(and(eq(courses.subjectCode, sub), eq(courses.catalogNumber, cat)))
          .limit(1);

        const [commRes] = await db.select().from(communicationList).where(eq(communicationList.courseCode, c)).limit(1);

        return {
            courseCode: c,
            subject: sub,
            catalog: cat,
            units: parseFloat(courseRes?.units || "0.5"),
            category: courseRes?.category || undefined,
            isList1: commRes?.listType === 1,
            isList2: commRes?.listType === 2
        };
    }));

    // 3. Run evaluation for each program
    const results = rows.map(row => {
        const engine = new DegreeEngine(row.rules as any[]);
        const report = engine.evaluate(resolvedCourses, assignments || {});
        const constraintsReport = engine.evaluateConstraints(resolvedCourses, options || {});
        return {
            programSlug: row.slug,
            programLabel: row.label,
            report,
            constraintsReport
        };
    });

    return res.json({ results });
  } catch (error) {
    logger.error({ error }, "Multi-degree audit failed");
    return res.status(500).json({ error: "Audit failed" });
  }
});

export default router;
