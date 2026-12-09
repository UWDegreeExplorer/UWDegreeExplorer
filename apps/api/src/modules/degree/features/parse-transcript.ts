import { Router, type IRouter } from "express";
import multer from "multer";
import { transcriptPdfTextToEditorText } from "@workspace/planner-engine/degree-audit";
import { requireAuth } from "../../access/public";
import { parsePdfText } from "../infrastructure/pdf-text";
import { badRequest } from "../../../shared/http/errors";

const router: IRouter = Router();
const upload = multer({ storage: multer.memoryStorage() });

/** POST /planner/audit/parse-transcript — PDF transcript upload -> editor text. */
router.post("/planner/audit/parse-transcript", requireAuth, upload.single("transcript"), async (req, res) => {
  if (!req.file) throw badRequest("No file uploaded");
  const text = await parsePdfText(req.file.buffer);
  res.json({ transcriptText: transcriptPdfTextToEditorText(text) });
});

export default router;
