import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { User } from "../models/User.js";
import { uploadOnCloudinary } from "../config/cloudinary.js";

const getProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select("-__v").populate("interviews");
  if (!user) {
    throw new ApiError(404, "User not found");
  }
  res.status(200).json(new ApiResponse(200, { user }, "User profile fetched successfully"));
});

const updateProfile = asyncHandler(async (req, res) => {
  const { name } = req.body;
  
  const user = await User.findById(req.user._id);
  if (!user) {
    throw new ApiError(404, "User not found");
  }

  if (name) user.name = name;
  
  await user.save();

  res.status(200).json(new ApiResponse(200, { user }, "Profile updated successfully"));
});

const uploadAvatar = asyncHandler(async (req, res) => {
  const avatarLocalPath = req.file?.path;

  if (!avatarLocalPath) {
    throw new ApiError(400, "Avatar file is missing");
  }

  const avatar = await uploadOnCloudinary(avatarLocalPath);

  if (!avatar) {
    throw new ApiError(500, "Error uploading avatar to Cloudinary");
  }

  const user = await User.findByIdAndUpdate(
    req.user._id,
    {
      $set: { photo: avatar.url },
    },
    { new: true }
  ).select("-__v");

  res.status(200).json(new ApiResponse(200, { user }, "Avatar updated successfully"));
});

const getUserInterviews = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).populate({
    path: "interviews",
    options: { sort: { createdAt: -1 } }
  });

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  res.status(200).json(new ApiResponse(200, { interviews: user.interviews }, "Interviews fetched successfully"));
});

const getDashboardData = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).populate("interviews");

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  // Dashboard calculations
  const totalInterviews = user.interviews.length;
  let averageScore = 0;
  let bestScore = 0;
  let recentInterviews = [];

  if (totalInterviews > 0) {
    const totalScoreSum = user.interviews.reduce((acc, curr) => acc + (curr.finalScore || 0), 0);
    averageScore = Math.round(totalScoreSum / totalInterviews);
    
    bestScore = Math.max(...user.interviews.map(i => i.finalScore || 0));
    
    recentInterviews = [...user.interviews].sort((a, b) => b.createdAt - a.createdAt).slice(0, 5);
  }

  res.status(200).json(new ApiResponse(200, { 
    totalInterviews, 
    averageScore, 
    bestScore, 
    recentInterviews,
    credits: user.credits
  }, "Dashboard data fetched successfully"));
});

export { getProfile, updateProfile, uploadAvatar, getUserInterviews, getDashboardData };
