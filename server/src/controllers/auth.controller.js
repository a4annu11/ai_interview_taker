import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { User } from "../models/User.js";
import { generateToken } from "../utils/generateToken.js";

const authenticateUser = asyncHandler(async (req, res) => {
  const { firebaseToken } = req.body;
  const firebaseUser = req.firebaseUser;

  if (!firebaseUser) {
    throw new ApiError(401, "Invalid authentication request");
  }

  // Check if user exists
  let user = await User.findOne({ firebaseUid: firebaseUser.uid });

  if (!user) {
    // Determine provider
    const provider = firebaseUser.firebase.sign_in_provider === "password" ? "email" : "google";
    
    // Create new user
    user = await User.create({
      name: firebaseUser.name || firebaseUser.email.split("@")[0],
      email: firebaseUser.email,
      photo: firebaseUser.picture || "",
      provider,
      firebaseUid: firebaseUser.uid,
    });
  }

  // Generate JWT token for our backend
  const token = generateToken(user._id);

  res.status(200).json(
    new ApiResponse(200, { user, token }, "Authentication successful")
  );
});

const getMe = asyncHandler(async (req, res) => {
  const user = req.user;
  res.status(200).json(new ApiResponse(200, { user }, "User profile fetched successfully"));
});

export { authenticateUser, getMe };
