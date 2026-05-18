import jwt from "jsonwebtoken";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { User } from "../models/User.js";
import admin from "../config/firebase.js";

const protect = asyncHandler(async (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith("Bearer")
  ) {
    try {
      token = req.headers.authorization.split(" ")[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      
      req.user = await User.findById(decoded.id).select("-__v");
      
      if (!req.user) {
        throw new ApiError(401, "Not authorized, user not found");
      }
      
      next();
    } catch (error) {
      throw new ApiError(401, "Not authorized, token failed");
    }
  }

  if (!token) {
    throw new ApiError(401, "Not authorized, no token");
  }
});

const verifyFirebaseToken = asyncHandler(async (req, res, next) => {
  const { firebaseToken } = req.body;
  
  if (!firebaseToken) {
    throw new ApiError(400, "Firebase token is required");
  }

  try {
    const decodedToken = await admin.auth().verifyIdToken(firebaseToken);
    req.firebaseUser = decodedToken;
    next();
  } catch (error) {
    throw new ApiError(401, "Invalid Firebase token");
  }
});

export { protect, verifyFirebaseToken };
