import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { courses, courseVersions, courseRequirements, subjectBreadth } from "@workspace/db/schema";
import { eq, or, and, inArray } from "drizzle-orm";
import { logger } from "../../../shared/infrastructure/logger";

const router: IRouter = Router();

// --- BREADTH CONSTELLATION GRAPH ROUTES ---

/**
 * GET /breadth/graph
 * Returns nodes and edges for visualizing breadth requirement course chains.
 */
router.get("/planner/breadth/graph", async (req, res) => {
  try {
    const { category } = req.query;

    logger.debug({ category: category || "All" }, "Graph API fetching data");

    // 1. Fetch all subjects and their breadth categories
    const brSubjects = await db.select().from(subjectBreadth);
    const subjectToCategory = new Map(brSubjects.map(s => [s.subjectCode, s.category]));
    const brSubjectCodes = brSubjects.map(s => s.subjectCode).filter(Boolean) as string[];

    logger.debug({ count: brSubjectCodes.length }, "Graph API found BR subjects");

    if (brSubjectCodes.length === 0) {
      return res.json({ nodes: [], links: [] });
    }

    // 2. Fetch all courses in these subjects along with their requirements
    // Simplified query to avoid subquery issues during debug
    const rawCourses = await db
      .select({
        courseId: courses.courseId,
        subjectCode: courses.subjectCode,
        catalogNumber: courses.catalogNumber,
        title: courseVersions.title,
        prereqIds: courseRequirements.prereqIds,
      })
      .from(courses)
      .innerJoin(courseVersions, eq(courses.courseId, courseVersions.courseId))
      .leftJoin(courseRequirements, eq(courses.courseId, courseRequirements.courseId))
      .where(inArray(courses.subjectCode, brSubjectCodes));

    logger.debug({ count: rawCourses.length }, "Graph API fetched raw course records");

    // 3. Build Nodes and Edges
    const nodesMap = new Map();
    const links: any[] = [];

    // First pass: Deduplicate and store courses
    const tempNodes = new Map();
    rawCourses.forEach(course => {
      const existing = tempNodes.get(course.courseId);
      if (!existing || (course.prereqIds?.length || 0) > (existing.prereqIds?.length || 0)) {
        tempNodes.set(course.courseId, course);
      }
    });

    // Map of subjectCode -> Array of categories
    const subjectToCategories = new Map();
    brSubjects.forEach(s => {
      const existing = subjectToCategories.get(s.subjectCode) || [];
      existing.push(s.category);
      subjectToCategories.set(s.subjectCode, existing);
    });

    // Second pass: Identify connections
    const connectedNodeIds = new Set();
    tempNodes.forEach(course => {
      if (course.prereqIds) {
        const prereqs = course.prereqIds.split(",").map((id: string) => id.trim());
        prereqs.forEach((pId: string) => {
          if (tempNodes.has(pId)) {
            links.push({ source: pId, target: course.courseId });
            connectedNodeIds.add(pId);
            connectedNodeIds.add(course.courseId);
          }
        });
      }
    });

    // Third pass: Collect nodes to return
    const nodesToReturn: any[] = [];
    const maxNodes = 1000;

    tempNodes.forEach((course, id) => {
      const cats = subjectToCategories.get(course.subjectCode || []) || [];
      
      // If filtering by category, check if this subject is in that category
      if (category && !cats.includes(category)) return;
      
      const isConnected = connectedNodeIds.has(id);
      
      // If we are over the limit, prioritize connected nodes
      if (!category && nodesToReturn.length >= maxNodes && !isConnected) return;

      nodesToReturn.push({
        id: id,
        code: `${course.subjectCode} ${course.catalogNumber}`,
        title: course.title,
        category: cats[0] || "Other", // For color, just pick first one or default
      });
      nodesMap.set(id, true);
    });

    // Final pass: Filter links to only those where both nodes are in nodesToReturn
    const finalLinks = links.filter(l => nodesMap.has(l.source) && nodesMap.has(l.target));

    logger.debug({ nodes: nodesToReturn.length, links: finalLinks.length }, "Graph API returning graph");
    return res.json({ nodes: nodesToReturn, links: finalLinks });
  } catch (error) {
    logger.error({ error }, "Graph API error");
    return res.status(500).json({ message: "Failed to build course graph" });
  }
});

export default router;
