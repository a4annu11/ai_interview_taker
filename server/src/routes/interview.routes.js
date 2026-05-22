import express from "express";
import { startInterview, getInterviewDetails } from "../controllers/interview.controller.js";
import { protect } from "../middleware/auth.middleware.js";
import { checkCredits } from "../middleware/credits.middleware.js";

const router = express.Router();

router.use(protect); // Require auth

router.post("/start", checkCredits, startInterview);
router.get("/:id", getInterviewDetails);



export default router;
