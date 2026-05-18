import express from "express";
import { authenticateUser, getMe } from "../controllers/auth.controller.js";
import { protect, verifyFirebaseToken } from "../middleware/auth.middleware.js";
import { authLimiter } from "../middleware/rateLimit.middleware.js";

const router = express.Router();

router.post("/authenticate", authLimiter, verifyFirebaseToken, authenticateUser);
router.get("/me", protect, getMe);

export default router;
