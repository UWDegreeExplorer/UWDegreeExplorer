import { Router, type IRouter } from "express";
import { logger } from "../../../shared/infrastructure/logger";
import { parseQuestSchedule } from "../../schedule/public";
import { fetchUWFlowRatings, fetchUWFlowProfRatings } from "../../catalog/public";
import { getWalkingTime } from "../infrastructure/campus-geo";
import { calculateWorkloadScore } from "../domain/workload-score";

const router: IRouter = Router();

// --- ACADEMIC WORKLOAD ANALYZER ROUTES ---

router.post("/planner/workload/analyze", async (req, res) => {
  const { text, courses, term } = req.body;

  // Log the incoming analysis request for monitoring and debugging
  console.log(`[Workload Analyze] Request received. Text length: ${text?.length || 0}, Courses: ${courses?.length || 0}, Term: ${term}`);

  if (!text && (!courses || !term)) {
    return res.status(400).json({ error: "No text or course data provided" });
  }

  try {
    let data;
    if (courses && term) {
      // Standardize input course objects if they originate from the database persistence layer
      const normalizedCourses = courses.map((c: any) => {
        // Ensure the 'days' field is formatted as a single string
        const dayStr = Array.isArray(c.days) ? c.days.join("") : (c.days || "");
        if (!c.time && dayStr && c.startTime && c.endTime) {
          return { ...c, time: `${dayStr} ${c.startTime} ${c.endTime}` };
        }
        return c;
      });
      data = { term, courses: normalizedCourses };
    } else {
      data = parseQuestSchedule(text);
    }

    // Concurrently fetch difficulty ratings and perform commute stress analysis
    const courseResults = await Promise.all(data.courses.map(async (c: any) => {
      const code = c.courseCode || "Unknown Unknown";
      const [subject, catalog] = code.split(" ");
      const [courseRatings, profRatings] = await Promise.all([
        fetchUWFlowRatings(subject || "Unknown", catalog || "Unknown"),
        fetchUWFlowProfRatings(c.instructor || "")
      ]);
      return { ...c, time: c.time || "", courseRatings, profRatings };
    }));

    // Group class sessions by day of the week to calculate travel times between buildings
    const dayMap: any = { MO: "Mon", TU: "Tue", WE: "Wed", TH: "Thu", FR: "Fri" };
    const dayStruct: any = { Mon: [], Tue: [], Wed: [], Thu: [], Fri: [] };

    courseResults.forEach((c: any) => {
      const timeStr = c.time || "";
      const parts = timeStr.split(" ");
      if (parts.length < 3) return;
      const daysStr = parts[0];
      const startStr = parts[1];
      const endStr = parts[parts.length - 1];

      const roomStr = c.room || "Unknown";
      const bParts = roomStr.split(" ");
      const bCode = bParts[0];
      const bFloor = (bParts[1] && bParts[1][0]) || "1";

      // Robust day parser handling Quest codes (MO, TU), legacy codes (M, T), and special cases (Th)
      let i = 0;
      while (i < daysStr.length) {
        let dKey = "";
        // Match two-letter standard codes first
        const nextTwo = daysStr.substring(i, i + 2);
        if (["MO", "TU", "WE", "TH", "FR"].includes(nextTwo)) {
          dKey = nextTwo;
          i += 2;
        }
        // Handle Quest-specific 'Th' for Thursday
        else if (daysStr[i] === "T" && daysStr[i + 1] === "h") {
          dKey = "TH";
          i += 2;
        } else {
          // Fallback to single-letter mapping
          const singleMap: any = { 'M': 'MO', 'T': 'TU', 'W': 'WE', 'F': 'FR' };
          dKey = singleMap[daysStr[i]] || daysStr[i];
          i += 1;
        }

        const dayName = dayMap[dKey];
        if (dayName) {
          const startDate = new Date(`1970-01-01T${startStr}:00`);
          const endDate = new Date(`1970-01-01T${endStr}:00`);

          if (!isNaN(startDate.getTime()) && !isNaN(endDate.getTime())) {
            dayStruct[dayName].push({
              start: startDate,
              end: endDate,
              bCode,
              bFloor,
              ref: c
            });
          }
        }
      }
    });

    // Calculate walking time and stress level for back-to-back classes
    Object.keys(dayStruct).forEach((day) => {
      const dailyCourses = dayStruct[day].sort((a: any, b: any) => a.start - b.start);
      for (let i = 0; i < dailyCourses.length - 1; i++) {
        const curr = dailyCourses[i];
        const nxt = dailyCourses[i + 1];
        if (curr.bCode !== "ONLN" && nxt.bCode !== "ONLN") {
          const wTime = getWalkingTime(curr.bCode, curr.bFloor, nxt.bCode, nxt.bFloor);
          const gap = (nxt.start - curr.end) / 60000;
          const stress = wTime > gap ? "impossible" : (wTime > 15 || gap - wTime < 5) ? "high" : "low";

          if (!curr.ref.commute) curr.ref.commute = [];
          curr.ref.commute.push({ to: nxt.ref.courseCode, walk: wTime, gap, stress, day });
        }
      }
    });

    const finalScore = calculateWorkloadScore(data.term, courseResults);
    return res.json({ term: data.term, courses: courseResults, score: finalScore });
  } catch (error: any) {
    logger.error({ error }, "Workload analysis failed");
    return res.status(500).json({ error: error.message || "Analysis failed" });
  }
});

export default router;
