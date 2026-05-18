import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { Interview } from "../models/Interview.js";

const getAnalytics = asyncHandler(async (req, res) => {
  const userId = req.user._id;

  const stats = await Interview.aggregate([
    { $match: { userId, status: "completed" } },
    {
      $group: {
        _id: null,
        totalInterviews: { $sum: 1 },
        averageScore: { $avg: "$finalScore" },
        bestScore: { $max: "$finalScore" },
        averageTechScore: { $avg: "$technicalScore" },
        averageCommScore: { $avg: "$communicationScore" }
      }
    }
  ]);

  const data = stats.length > 0 ? stats[0] : {
    totalInterviews: 0,
    averageScore: 0,
    bestScore: 0,
    averageTechScore: 0,
    averageCommScore: 0
  };

  res.status(200).json(new ApiResponse(200, data, "Analytics fetched successfully"));
});

const getPerformance = asyncHandler(async (req, res) => {
  const userId = req.user._id;

  const trends = await Interview.find({ userId, status: "completed" })
    .sort({ createdAt: 1 })
    .select("createdAt finalScore role")
    .limit(10); // Last 10 interviews to build a performance chart

  res.status(200).json(new ApiResponse(200, { trends }, "Performance trends fetched successfully"));
});

export { getAnalytics, getPerformance };
