import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { User } from "../models/User.js";

const checkCredits = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.user._id);
  
  if (!user) {
    throw new ApiError(404, "User not found");
  }

  if (user.credits <= 0) {
    throw new ApiError(402, "Insufficient credits to start an interview. Please purchase more credits.");
  }

  next();
});

export { checkCredits };
