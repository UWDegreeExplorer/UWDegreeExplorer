import { db } from "@workspace/db";
import { courses, subjectBreadth, communicationList } from "@workspace/db/schema";
import { and, eq } from "drizzle-orm";
import { splitCourseCode } from "@workspace/planner-engine/degree-audit";
import type { CourseFacts } from "../domain/ports";

/** Looks up units, breadth category and communication-list membership. */
export const drizzleCourseFacts: CourseFacts = {
  async describe(courseCode) {
    const { subject, catalog } = splitCourseCode(courseCode);
    const [course] = await db
      .select({ units: courses.units, category: subjectBreadth.category })
      .from(courses)
      .leftJoin(subjectBreadth, eq(courses.subjectCode, subjectBreadth.subjectCode))
      .where(and(eq(courses.subjectCode, subject), eq(courses.catalogNumber, catalog)))
      .limit(1);
    const [comm] = await db.select().from(communicationList).where(eq(communicationList.courseCode, courseCode)).limit(1);

    return {
      courseCode,
      subject,
      catalog,
      units: parseFloat(course?.units || "0.5"),
      category: course?.category || undefined,
      isList1: comm?.listType === 1,
      isList2: comm?.listType === 2,
    };
  },
};
