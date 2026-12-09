import { Router, type IRouter } from "express";
import { optionalViewer } from "../../access/public";
import { findAccount } from "../application/accounts";
import { toPublicUser } from "../domain/public-user";

const router: IRouter = Router();

// Blocked accounts are signed out before reaching here (access/identifyViewer).
router.get("/auth/me", async (req, res) => {
  const viewer = optionalViewer(req);
  const user = viewer ? await findAccount(viewer.id) : null;
  res.json({ user: user ? toPublicUser(user) : null });
});

export default router;
