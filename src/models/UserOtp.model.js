import mongoose from "mongoose";

const userOtpSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "User ID is required"],
    },
    otp: {
      type: String,
      required: [true, "OTP is required"],
    },
    expiresIn: {
      type: Date,
      required: [true, "Expiration date is required"],
    },
  },
  { timestamps: true }
);

const UserOtpModel = mongoose.model("userOtp", userOtpSchema, "userOtp");
export default UserOtpModel;
