import { Router, type IRouter } from "express";
import { logger } from "../../../shared/infrastructure/logger";
import { and } from "drizzle-orm";
import multer from "multer";
import { parsePdfText } from "../infrastructure/pdf-text";

const router: IRouter = Router();

const upload = multer({ storage: multer.memoryStorage() });

/**
 * POST /audit/parse-transcript
 * Parses an uploaded PDF transcript and returns the extracted text for the editor.
 */
router.post("/planner/audit/parse-transcript", upload.single("transcript"), async (req: any, res) => {
  if (!req.session.userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  if (!req.file) {
    res.status(400).json({ error: "No file uploaded" });
    return;
  }

  try {
    const text = await parsePdfText(req.file.buffer);
    
    // Improved course extraction matching "SUBJECT  CATALOG"
    const regex = /\b([A-Z]{2,10})\s+(\d{1,3}[A-Z]?)\b/g;
    let match;
    const coursesFound = [];
    const EXCLUDED = ["GPA", "TERM", "LEVEL", "FALL", "WINTER", "SPRING", "SUMMER"];
    
    while ((match = regex.exec(text)) !== null) {
      const subject = match[1];
      const catalog = match[2];
      if (EXCLUDED.includes(subject)) continue;
      coursesFound.push(`${subject} ${catalog} 0.50`);
    }

    // Deduplicate
    const uniqueCourses = Array.from(new Set(coursesFound));
    
    return res.json({ transcriptText: uniqueCourses.join("\n") });
  } catch (error) {
    logger.error({ error }, "Failed to parse transcript PDF");
    return res.status(500).json({ error: "Failed to parse transcript PDF" });
  }
});

export default router;
