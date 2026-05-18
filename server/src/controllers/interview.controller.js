import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { Interview } from "../models/Interview.js";
import { InterviewMessage } from "../models/InterviewMessage.js";
import { User } from "../models/User.js";

const startInterview = asyncHandler(async (req, res) => {
  const { role, difficulty } = req.body;

  if (!role || typeof role !== 'string' || role.trim().length < 2) {
    throw new ApiError(400, "Role is required and must be at least 2 characters long");
  }

  const validDifficulties = ["Beginner", "Intermediate", "Advanced"];
  if (!difficulty || !validDifficulties.includes(difficulty)) {
    throw new ApiError(400, "Difficulty is required and must be Beginner, Intermediate, or Advanced");
  }

  // Deduct 1 credit
  const user = await User.findByIdAndUpdate(
    req.user._id,
    { $inc: { credits: -1 } },
    { new: true }
  );

  const interview = await Interview.create({
    userId: req.user._id,
    role,
    difficulty,
    status: "in_progress"
  });

  // Link interview to user's history
  await User.findByIdAndUpdate(req.user._id, {
    $push: { interviews: interview._id }
  });

  res.status(201).json(new ApiResponse(201, { interview, creditsRemaining: user.credits }, "Interview started successfully"));
});

const getInterviewDetails = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const interview = await Interview.findById(id);
  
  if (!interview) {
    throw new ApiError(404, "Interview not found");
  }

  if (interview.userId.toString() !== req.user._id.toString()) {
    throw new ApiError(403, "Not authorized to access this interview");
  }

  const messages = await InterviewMessage.find({ interviewId: id }).sort({ createdAt: 1 });

  res.status(200).json(new ApiResponse(200, { interview, messages }, "Interview details fetched successfully"));
});

export { startInterview, getInterviewDetails };
