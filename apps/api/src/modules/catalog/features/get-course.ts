import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { courses, courseVersions, courseRequirements, courseOfferings } from "@workspace/db/schema";
import { eq, and, sql } from "drizzle-orm";
import { fetchUWFlowRatings } from "../infrastructure/uwflow-ratings";
import { logger } from "../../../shared/infrastructure/logger";

const router: IRouter = Router();

// --- CALENDAR & COURSE DETAIL ROUTES ---

/**
 * GET /courses/:id
 * Fetches full details for a single course, including its requirements and offering history.
 * Supports both numeric Kuali IDs and alphanumeric course codes (e.g., CS135).
 */
router.get("/planner/courses/:id", async (req, res) => {
  try {
    const { id } = req.params;

    // 1. Retrieve the primary course metadata and its requirement rules
    let courseQuery = db
      .select({
        course: courses,
        version: courseVersions,
        requirements: courseRequirements,
      })
      .from(courses)
      .leftJoin(courseVersions, eq(courses.courseId, courseVersions.courseId))
      .leftJoin(courseRequirements, eq(courses.courseId, courseRequirements.courseId));

    let courseData: any[] = [];

    // Determine if the provided ID is a standard 6-digit numeric Kuali code
    if (/^\d{6}$/.test(id)) {
      courseData = await courseQuery
        .where(eq(courses.courseId, id))
        .orderBy(sql`${courseVersions.versionId} DESC`)
        .limit(1);
    } else {
      // Fallback: Attempt to resolve as an alphanumeric alias (e.g., "CS135" or "CS 135")
      const match = id.match(/^([A-Z]+)\s*([0-9][A-Z0-9]*)$/i);
      if (match) {
        const sub = match[1].toUpperCase();
        const cat = match[2].toUpperCase();
        courseData = await courseQuery
          .where(and(eq(courses.subjectCode, sub), eq(courses.catalogNumber, cat)))
          .orderBy(sql`${courseVersions.versionId} DESC`)
          .limit(1);
      } else {
        courseData = [];
      }
    }

    if (courseData.length === 0) {
      res.status(404).json({ message: "Course not found" });
      return;
    }

    const { course, version, requirements } = courseData[0];

    // 2. Fetch community ratings from UWFlow asynchronously
    const uwflowRating = await fetchUWFlowRatings(
      course.subjectCode || "",
      course.catalogNumber || ""
    );

    // 3. Retrieve the historical term offerings for this course
    const offerings = await db
      .select({
        termCode: courseOfferings.termCode,
      })
      .from(courseOfferings)
      .where(eq(courseOfferings.courseId, id))
      .orderBy(sql`${courseOfferings.termCode} DESC`);

    // Extract unique term codes to build the history timeline
    const history = Array.from(new Set(offerings.map(o => o.termCode))).filter(Boolean);

    res.json({
      ...course,
      title: version?.title,
      description: version?.description,
      requirementsRaw: version?.requirements,
      prereqJson: requirements?.prereqJson,
      prereqRaw: requirements?.prereqRaw,
      coreqRaw: requirements?.coreqRaw,
      antireqRaw: requirements?.antireqRaw,
      offeringHistory: history,
      uwflowRating,
    });
  } catch (error) {
    logger.error({ error }, "Failed to fetch course details");
    res.status(500).json({ message: "Internal Server Error" });
  }
});

export default router;
