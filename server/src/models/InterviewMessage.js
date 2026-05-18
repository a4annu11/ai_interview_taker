import mongoose from "mongoose";

const interviewMessageSchema = new mongoose.Schema(
  {
    interviewId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Interview",
      required: true,
    },
    question: {
      type: String,
      required: true,
    },
    answer: {
      type: String,
      default: null,
    },
    feedback: {
      type: String,
      default: null,
    },
    score: {
      type: Number,
      default: null,
    },
    followUpQuestion: {
      type: String,
      default: null,
    },
  },
  { timestamps: true }
);

export const InterviewMessage = mongoose.model("InterviewMessage", interviewMessageSchema);
