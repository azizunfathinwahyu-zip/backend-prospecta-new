import mongoose from "mongoose";

const resetPassTokenSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "User ID is required"],
    },
    credentialToken: {
      type: String,
      required: [true, "Token is required"],
    },
    expiresIn: {
      type: Date,
      required: [true, "Expiration date is required"],
    },
  },
  { timestamps: true }
);

const ResetPassTokenModel = mongoose.model(
  "resetPassToken",
  resetPassTokenSchema,
  "resetPassToken"
);
export default ResetPassTokenModel;
