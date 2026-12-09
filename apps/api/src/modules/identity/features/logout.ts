import { Router, type IRouter } from "express";

const router: IRouter = Router();

router.post("/auth/logout", (req, res) => {
  req.session.destroy(() => res.json({ ok: true }));
});

export default router;
