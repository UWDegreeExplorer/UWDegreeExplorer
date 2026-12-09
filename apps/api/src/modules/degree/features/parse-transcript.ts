import { Router, type IRouter } from "express";
import multer from "multer";
import { transcriptPdfTextToEditorText } from "@workspace/planner-engine/degree-audit";
import { logger } from "../../../shared/infrastructure/logger";
import { requireAuthJson } from "../../../shared/http/auth";
import { parsePdfText } from "../infrastructure/pdf-text";

const router: IRouter = Router();
const upload = multer({ storage: multer.memoryStorage() });

/** POST /planner/audit/parse-transcript — PDF transcript upload -> editor text. */
router.post("/planner/audit/parse-transcript", requireAuthJson, upload.single("transcript"), async (req, res) => {
  if (!req.file) {
    res.status(400).json({ error: "No file uploaded" });
    return;
  }
  try {
    const text = await parsePdfText(req.file.buffer);
    res.json({ transcriptText: transcriptPdfTextToEditorText(text) });
  } catch (error) {
    logger.error({ error }, "Failed to parse transcript PDF");
    res.status(500).json({ error: "Failed to parse transcript PDF" });
  }
});

export default router;
