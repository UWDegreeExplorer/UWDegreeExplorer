import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { userGradeComponents } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import { ownsGradeComponent } from "../application/ownership";
import { requireAuth, currentUserId } from "../../access/public";
import { idParam } from "../../../shared/http/request";
import { forbidden } from "../../../shared/http/errors";

const router: IRouter = Router();

// 5. Delete a grade component
router.delete("/planner/grades/components/:id", requireAuth, async (req, res) => {
  const userId = currentUserId(req);
  const id = idParam(req, "id", "Invalid component ID");

  if (!(await ownsGradeComponent(userId, id))) throw forbidden();

  await db.delete(userGradeComponents).where(eq(userGradeComponents.id, id));
  return res.json({ success: true });
});

export default router;
