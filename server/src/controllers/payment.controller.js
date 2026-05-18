import crypto from "crypto";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { Payment } from "../models/Payment.js";
import { User } from "../models/User.js";
import { razorpayInstance } from "../config/razorpay.js";
import { logger } from "../utils/logger.js";

const plans = {
  starter: { credits: 20, price: 99 }, // Price in INR
  pro: { credits: 75, price: 299 },
  premium: { credits: 200, price: 699 }
};

const createOrder = asyncHandler(async (req, res) => {
  const { plan } = req.body; // 'starter', 'pro', 'premium'

  if (!plan || !plans[plan]) {
    throw new ApiError(400, "Invalid plan selected");
  }

  const { credits, price } = plans[plan];

  const options = {
    amount: price * 100, // Amount is in currency subunits (paise)
    currency: "INR",
    receipt: `receipt_${req.user._id}_${Date.now()}`
  };

  const order = await razorpayInstance.orders.create(options);

  if (!order) {
    throw new ApiError(500, "Failed to create Razorpay order");
  }

  const payment = await Payment.create({
    userId: req.user._id,
    amount: price,
    creditsPurchased: credits,
    razorpayOrderId: order.id,
    status: "created"
  });

  res.status(200).json(new ApiResponse(200, { order, payment }, "Order created successfully"));
});

const verifyPayment = asyncHandler(async (req, res) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

  const payment = await Payment.findOne({ razorpayOrderId: razorpay_order_id });

  if (!payment) {
    throw new ApiError(404, "Payment record not found");
  }

  const generated_signature = crypto
    .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
    .update(razorpay_order_id + "|" + razorpay_payment_id)
    .digest("hex");

  if (generated_signature !== razorpay_signature) {
    payment.status = "failed";
    await payment.save();
    throw new ApiError(400, "Invalid signature. Payment verification failed");
  }

  payment.status = "success";
  payment.razorpayPaymentId = razorpay_payment_id;
  payment.razorpaySignature = razorpay_signature;
  await payment.save();

  const user = await User.findByIdAndUpdate(
    payment.userId,
    { $inc: { credits: payment.creditsPurchased } },
    { new: true }
  );

  res.status(200).json(new ApiResponse(200, { payment, credits: user.credits }, "Payment verified and credits added successfully"));
});

const getPaymentHistory = asyncHandler(async (req, res) => {
  const payments = await Payment.find({ userId: req.user._id }).sort({ createdAt: -1 });
  res.status(200).json(new ApiResponse(200, { payments }, "Payment history fetched successfully"));
});

const webhook = asyncHandler(async (req, res) => {
  // Webhook integration (optional, usually verifyPayment from client side is used, 
  // but webhook ensures payment success even if client disconnects)
  
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  const signature = req.headers["x-razorpay-signature"];

  if (!signature || !secret) return res.status(400).send("No signature or secret");

  const expectedSignature = crypto.createHmac("sha256", secret)
                                  .update(JSON.stringify(req.body))
                                  .digest("hex");

  if (expectedSignature === signature) {
    const event = req.body.event;
    
    if (event === "payment.captured") {
      const paymentData = req.body.payload.payment.entity;
      const orderId = paymentData.order_id;
      const paymentId = paymentData.id;

      const payment = await Payment.findOne({ razorpayOrderId: orderId });
      
      if (payment && payment.status === "created") {
        payment.status = "success";
        payment.razorpayPaymentId = paymentId;
        await payment.save();

        await User.findByIdAndUpdate(payment.userId, { $inc: { credits: payment.creditsPurchased } });
        logger.info(`Webhook: Payment ${paymentId} captured, credits added for order ${orderId}`);
      }
    }
    
    res.status(200).json({ status: "ok" });
  } else {
    res.status(400).send("Invalid signature");
  }
});

export { createOrder, verifyPayment, getPaymentHistory, webhook };
