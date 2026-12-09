import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { userCourseGrades, userGradeComponents } from "@workspace/db/schema";
import { listSavedSchedules } from "../../schedule/public";
import { eq, sql, inArray } from "drizzle-orm";
import { logger } from "../../../shared/infrastructure/logger";
import { requireAuthJson, currentUserId } from "../../../shared/http/auth";

const router: IRouter = Router();

// 1. Get all grade summaries for the user
router.get("/planner/grades", requireAuthJson, async (req, res) => {
  const userId = currentUserId(req);

  try {
    const grades = await db
      .select()
      .from(userCourseGrades)
      .where(eq(userCourseGrades.userId, userId))
      .orderBy(sql`${userCourseGrades.term} DESC`, userCourseGrades.courseCode);

    // Fetch all components for these courses to calculate summaries
    const allComponents = grades.length > 0
      ? await db
          .select()
          .from(userGradeComponents)
          .where(inArray(userGradeComponents.courseGradeId, grades.map(g => g.id)))
      : [];

    // Helper to calculate score recursively
    const calculateScore = (nodes: any[], courseId: number) => {
      const courseNodes = nodes.filter(n => n.courseGradeId === courseId);
      
      const solve = (parentId: number | null): number => {
        let sum = 0;
        const children = courseNodes.filter(n => n.parentId === parentId);
        for (const child of children) {
          if (child.isLeaf) {
            sum += (child.score || 0) * (child.weight / 100);
          } else {
            sum += solve(child.id) * (child.weight / 100);
          }
        }
        return sum;
      };

      const totalWeight = courseNodes
        .filter(n => n.parentId === null)
        .reduce((acc, curr) => acc + (curr.weight || 0), 0);

      return {
        currentGrade: solve(null),
        totalWeight
      };
    };

    // Get all current schedule course codes for reference
    const schedules = await listSavedSchedules(userId);
    
    const activeCourseMap = new Set();
    schedules.forEach(s => {
      const courses = (s.data as any[]) || [];
      courses.forEach(c => {
        if (c.courseCode) activeCourseMap.add(`${s.term}-${c.courseCode}`);
      });
    });

    const gradesWithStats = grades.map(g => {
      const stats = calculateScore(allComponents, g.id);
      return {
        ...g,
        ...stats,
        isActive: activeCourseMap.has(`${g.term}-${g.courseCode}`)
      };
    });

    return res.json(gradesWithStats);
  } catch (error) {
    logger.error({ error }, "Failed to fetch grades");
    return res.status(500).json({ error: "Internal Server Error" });
  }
});

export default router;
