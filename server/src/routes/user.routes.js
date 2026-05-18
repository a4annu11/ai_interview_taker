import express from "express";
import { getProfile, updateProfile, uploadAvatar, getUserInterviews, getDashboardData } from "../controllers/user.controller.js";
import { protect } from "../middleware/auth.middleware.js";
import { upload } from "../middleware/upload.middleware.js";

const router = express.Router();

router.use(protect); // All routes below require auth

router.get("/profile", getProfile);
router.patch("/profile", updateProfile);
router.post("/avatar", upload.single("avatar"), uploadAvatar);

router.get("/interviews", getUserInterviews);
router.get("/dashboard", getDashboardData);

export default router;
