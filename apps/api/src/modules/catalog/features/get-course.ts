import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { courses, courseVersions, courseRequirements, courseOfferings } from "@workspace/db/schema";
import { and, desc, eq } from "drizzle-orm";
import { fetchUWFlowRatings } from "../infrastructure/uwflow-ratings";
import { notFound } from "../../../shared/http/errors";

const router: IRouter = Router();

// --- CALENDAR & COURSE DETAIL ROUTES ---

/**
 * GET /courses/:id
 * Fetches full details for a single course, including its requirements and offering history.
 * Supports both numeric Kuali IDs and alphanumeric course codes (e.g., CS135).
 */
router.get("/planner/courses/:id", async (req, res) => {
  const { id } = req.params;

  // A 6-digit Kuali id, or a course code such as "CS135" / "CS 135".
  const code = id.match(/^([A-Z]+)\s*([0-9][A-Z0-9]*)$/i);
  const which = /^\d{6}$/.test(id)
    ? eq(courses.courseId, id)
    : code
      ? and(eq(courses.subjectCode, code[1].toUpperCase()), eq(courses.catalogNumber, code[2].toUpperCase()))
      : undefined;
  if (!which) throw notFound("Course not found");

  const [row] = await db
    .select({ course: courses, version: courseVersions, requirements: courseRequirements })
    .from(courses)
    .leftJoin(courseVersions, eq(courses.courseId, courseVersions.courseId))
    .leftJoin(courseRequirements, eq(courses.courseId, courseRequirements.courseId))
    .where(which)
    .orderBy(desc(courseVersions.versionId))
    .limit(1);
  if (!row) throw notFound("Course not found");
  const { course, version, requirements } = row;

  const [uwflowRating, offerings] = await Promise.all([
    fetchUWFlowRatings(course.subjectCode || "", course.catalogNumber || ""),
    db
      .selectDistinct({ termCode: courseOfferings.termCode })
      .from(courseOfferings)
      .where(eq(courseOfferings.courseId, course.courseId))
      .orderBy(desc(courseOfferings.termCode)),
  ]);
  const history = offerings.map((o) => o.termCode).filter(Boolean);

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
});

export default router;
