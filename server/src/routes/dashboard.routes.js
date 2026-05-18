import express from "express";
import { getAnalytics, getPerformance } from "../controllers/dashboard.controller.js";
import { protect } from "../middleware/auth.middleware.js";

const router = express.Router();

router.use(protect);

router.get("/analytics", getAnalytics);
router.get("/performance", getPerformance);

export default router;
