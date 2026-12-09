import { Router, type IRouter } from "express";
import { z } from "zod";
import { currentUserId } from "../../../../shared/http/auth";
import { listUsers, getUserDetail, serializeUser } from "../../infrastructure/admin-read-models";
import { blockUser, unblockUser } from "../../application/commands";
import { intParam, sendModerationError } from "./_http";

const router: IRouter = Router();

const ListQuery = z.object({
  search: z.string().optional(),
  status: z.enum(["all", "active", "blocked"]).optional(),
  role: z.enum(["all", "admin", "moderator", "member"]).optional(),
  limit: z.coerce.number().int().min(1).max(200).optional(),
  offset: z.coerce.number().int().min(0).optional(),
});

router.get("/admin/users", async (req, res) => {
  const q = ListQuery.safeParse(req.query);
  if (!q.success) {
    res.status(400).json({ error: q.error.message });
    return;
  }
  res.json(await listUsers(q.data));
});

router.get("/admin/users/:id", async (req, res) => {
  const id = intParam(req.params.id);
  const detail = id ? await getUserDetail(id) : null;
  if (!detail) {
    res.status(404).json({ error: "User not found" });
    return;
  }
  res.json(detail);
});

router.post("/admin/users/:id/block", async (req, res) => {
  const id = intParam(req.params.id);
  if (!id) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const reason = typeof req.query.reason === "string" ? req.query.reason : (req.body?.reason ?? null);
  try {
    res.json(await serializeUser(await blockUser(currentUserId(req), id, reason)));
  } catch (err) {
    sendModerationError(res, err);
  }
});

router.post("/admin/users/:id/unblock", async (req, res) => {
  const id = intParam(req.params.id);
  if (!id) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  try {
    res.json(await serializeUser(await unblockUser(id)));
  } catch (err) {
    sendModerationError(res, err);
  }
});

export default router;
