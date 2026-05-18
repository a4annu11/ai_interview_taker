import express from "express";
import { createOrder, verifyPayment, getPaymentHistory, webhook } from "../controllers/payment.controller.js";
import { protect } from "../middleware/auth.middleware.js";

const router = express.Router();

router.post("/webhook", webhook); // Webhook does not need user auth, razorpay sends it

router.use(protect); // Routes below require auth

router.post("/create-order", createOrder);
router.post("/verify", verifyPayment);
router.get("/history", getPaymentHistory);

export default router;
