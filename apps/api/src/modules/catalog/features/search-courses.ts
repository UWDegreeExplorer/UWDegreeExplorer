import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { courses, courseVersions, courseRequirements, subjectBreadth } from "@workspace/db/schema";
import { eq, ilike, or, and, sql, not } from "drizzle-orm";
import { logger } from "../../../shared/infrastructure/logger";

const router: IRouter = Router();

/**
 * GET /courses
 * Searches for courses based on query string, subject, and academic level.
 */
router.get("/planner/courses", async (req, res) => {
  try {
    const { q, subject, level } = req.query;

    let whereClause = [];

    if (q && typeof q === "string") {
      const normalizedSearch = q.replace(/\s+/g, '');
      whereClause.push(or(
        ilike(courses.courseId, `%${q}%`),
        ilike(courseVersions.title, `%${q}%`),
        ilike(courses.subjectCode, `%${q}%`),
        ilike(courses.catalogNumber, `%${q}%`),
        // Support searching for concatenated codes (e.g., "CS135") by normalizing whitespace
        sql`(${courses.subjectCode} || ${courses.catalogNumber}) ILIKE ${'%' + normalizedSearch + '%'}`
      ));
    }

    if (subject && subject !== "All" && typeof subject === "string") {
      whereClause.push(eq(courses.subjectCode, subject));
    }

    if (level && level !== "All" && typeof level === "string") {
      if (level === "Other") {
        // Filter for courses that do not match standard 1xx-4xx levels
        const undergraduateLevels = or(
          ilike(courses.catalogNumber, '1%'),
          ilike(courses.catalogNumber, '2%'),
          ilike(courses.catalogNumber, '3%'),
          ilike(courses.catalogNumber, '4%')
        );
        if (undergraduateLevels) {
          whereClause.push(not(undergraduateLevels));
        }
      } else {
        // Filter by the first digit of the catalog number (e.g., "100" matches "1%")
        whereClause.push(ilike(courses.catalogNumber, `${level.substring(0, 1)}%`));
      }
    }

    const results = await db
      .selectDistinctOn([courses.subjectCode, courses.catalogNumber], {
        courseId: courses.courseId,
        subjectCode: courses.subjectCode,
        catalogNumber: courses.catalogNumber,
        units: courses.units,
        title: courseVersions.title,
        description: courseVersions.description,
        breadthCategory: subjectBreadth.category,
        prereqRaw: courseRequirements.prereqRaw,
      })
      .from(courses)
      .leftJoin(courseVersions, eq(courses.courseId, courseVersions.courseId))
      .leftJoin(subjectBreadth, eq(courses.subjectCode, subjectBreadth.subjectCode))
      .leftJoin(courseRequirements, eq(courses.courseId, courseRequirements.courseId))
      .where(whereClause.length > 0 ? and(...whereClause) : undefined)
      .orderBy(courses.subjectCode, courses.catalogNumber, sql`${courseVersions.versionId} DESC`)
      .limit(100);

    logger.debug({ q, subject, level, count: results.length }, "Catalog course search completed");

    // Deduplicate results in-memory using courseId as the unique key
    const uniqueResults = Array.from(new Map(results.map(item => [item.courseId, item])).values());

    res.json(uniqueResults);
  } catch (error) {
    logger.error({ error }, "Failed to fetch courses");
    res.status(500).json({ message: "Internal Server Error" });
  }
});

export default router;
