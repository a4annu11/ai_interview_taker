import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    photo: {
      type: String,
      default: "",
    },
    provider: {
      type: String,
      enum: ["google", "email"],
      required: true,
    },
    firebaseUid: {
      type: String,
      required: true,
      unique: true,
    },
    credits: {
      type: Number,
      default: 3,
    },
    interviews: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Interview",
      },
    ],
  },
  { timestamps: true }
);

export const User = mongoose.model("User", userSchema);
