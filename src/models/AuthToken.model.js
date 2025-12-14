import mongoose from "mongoose";
import crypto from "crypto";

const authTokenSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: [true, "User ID is required"],
        },
        tokenHash: {
            type: String,
            required: [true, "Token hash is required"],
            unique: true,
        },
        expiresAt: {
            type: Date,
            required: [true, "Expiration date is required"],
            index: true,
        },
        revokedAt: {
            type: Date,
            default: null,
        },
    },
    { timestamps: true }
);

// Static method to hash token
authTokenSchema.statics.hashToken = function (token) {
    return crypto.createHash("sha256").update(token).digest("hex");
};

// Method to check if token is valid
authTokenSchema.methods.isValid = function () {
    return !this.revokedAt && this.expiresAt > new Date();
};

// Method to revoke token
authTokenSchema.methods.revoke = function () {
    this.revokedAt = new Date();
    return this.save();
};

const AuthTokenModel = mongoose.model(
    "authToken",
    authTokenSchema,
    "authToken"
);
export default AuthTokenModel;
