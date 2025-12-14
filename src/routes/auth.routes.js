import express from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import {
    userLoginValidation,
    userRegisterValidation,
    verifyUserValidation,
    verifyOtpValidation,
    refreshTokenValidation,
    resetPassValidation,
} from "../validations/auth.validation.js";
import UserModel from "../models/User.model.js";
import AuthTokenModel from "../models/AuthToken.model.js";
import AppError from "../utils/AppError.js";
import { upload } from "../services/uploadImage.services.js";
import ResetPassModel from "../models/ResetPassToken.model.js";
import { resetPassEmail } from "../services/resetPassEmail.services.js";
import authenticateTokenHandler from "../middlewares/authenticateToken.middleware.js";

const authRouter = express.Router();

authRouter.post("/register", upload.single("image"), async (req, res) => {
    const validation = userRegisterValidation.validate(req.body);
    if (validation.error || !req.body)
        throw new AppError("Invalid payload", 400);

    const isUserRegistered = !!(await UserModel.findOne({
        email: validation.value.email,
    }));
    if (isUserRegistered) throw new AppError("User registered", 409);

    const hashedPassword = await bcrypt.hash(validation.value.password, 10);

    const { username, email, role } = validation.value;

    const newUser = new UserModel({
        username,
        email,
        password: hashedPassword,
        role,
        image: req.file ? req.file.filename : "",
    });

    await newUser.save();

    res.status(200).set("Content-Type", "application/json").json({
        status: "success",
        message: "User created successfully",
    });
});

authRouter.post("/login", async (req, res) => {
    const validation = userLoginValidation.validate(req.body);
    if (validation.error || !req.body)
        throw new AppError("Invalid payload", 400);

    const user = await UserModel.findOne({ email: validation.value.email });

    if (!user) throw new AppError("Invalid email or password", 401);

    const { _id, username, email, role, password, image } = user;

    const isPasswordCorrect = await bcrypt.compare(
        validation.value.password,
        password
    );
    if (!isPasswordCorrect)
        throw new AppError("Invalid email or password", 401);

    // Generate tokens
    const accessToken = jwt.sign(
        { _id, username, email, role },
        process.env.JWT_ACCESS_KEY,
        { expiresIn: "10m" }
    );
    const refreshToken = jwt.sign(
        { _id, username, email, role },
        process.env.JWT_REFRESH_KEY,
        { expiresIn: "24h" }
    );

    // Hash and save refresh token to database
    const tokenHash = AuthTokenModel.hashToken(refreshToken);
    const newRefreshToken = new AuthTokenModel({
        userId: _id,
        tokenHash: tokenHash,
        expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24), // 24 hours
    });

    await newRefreshToken.save();

    // Set HTTP-only cookie for access token
    res.cookie("accessToken", accessToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
        maxAge: 10 * 60 * 1000, // 10 minutes
    });

    res.status(200)
        .set("Content-Type", "application/json")
        .json({
            status: "success",
            data: {
                accessToken,
                refreshToken,
                expiresIn: 600, // 10 minutes in seconds
            },
        });
});

// Get current authenticated user
authRouter.get("/me", authenticateTokenHandler, async (req, res) => {
    const imageUrl = req.user.image
        ? `${req.protocol}://${req.get("host")}/images/${req.user.image}`
        : null;

    res.status(200)
        .set("Content-Type", "application/json")
        .json({
            status: "success",
            data: {
                user: {
                    _id: req.user._id,
                    username: req.user.username,
                    email: req.user.email,
                    role: req.user.role,
                    image: imageUrl,
                },
            },
        });
});

// Logout - clear cookie and optionally revoke refresh token
authRouter.post("/logout", authenticateTokenHandler, async (req, res) => {
    // Get refresh token from request body (optional) - handle cases where body might be invalid
    let refreshToken = null;

    try {
        refreshToken =
            req.body && typeof req.body === "object"
                ? req.body.refreshToken
                : null;
    } catch (error) {
        // Ignore body parsing errors for logout
        refreshToken = null;
    }

    if (refreshToken) {
        try {
            const tokenHash = AuthTokenModel.hashToken(refreshToken);
            const storedToken = await AuthTokenModel.findOne({ tokenHash });

            if (storedToken) {
                await storedToken.revoke();
            }
        } catch (error) {
            // Continue logout even if token revocation fails
            console.error("Token revocation error:", error);
        }
    }

    res.clearCookie("accessToken");
    res.status(200).set("Content-Type", "application/json").json({
        status: "success",
        message: "Logged out successfully",
    });
});

authRouter.post("/refresh-token", async (req, res) => {
    const validation = refreshTokenValidation.validate(req.body);
    if (validation.error || !req.body)
        throw new AppError("Invalid payload", 400);

    const providedToken = validation.value.token;
    const tokenHash = AuthTokenModel.hashToken(providedToken);

    // Find token in database
    const storedToken = await AuthTokenModel.findOne({ tokenHash });
    if (!storedToken) throw new AppError("Refresh token invalid", 401);

    // Check if token is still valid (not revoked and not expired)
    if (!storedToken.isValid()) {
        throw new AppError("Refresh token expired or revoked", 401);
    }

    // Verify JWT
    jwt.verify(
        providedToken,
        process.env.JWT_REFRESH_KEY,
        async (err, decoded) => {
            if (err) {
                throw new AppError("Invalid refresh token", 401);
            }

            const { _id, username, email, role } = decoded;

            // Verify user still exists
            const user = await UserModel.findById(_id);
            if (!user) throw new AppError("User not found", 401);

            // Generate new access token
            const newAccessToken = jwt.sign(
                { _id, username, email, role },
                process.env.JWT_ACCESS_KEY,
                { expiresIn: "10m" }
            );

            // Token rotation (best practice): generate new refresh token
            const newRefreshToken = jwt.sign(
                { _id, username, email, role },
                process.env.JWT_REFRESH_KEY,
                { expiresIn: "24h" }
            );

            const newTokenHash = AuthTokenModel.hashToken(newRefreshToken);

            // Revoke old refresh token
            await storedToken.revoke();

            // Save new refresh token
            const tokenRecord = new AuthTokenModel({
                userId: _id,
                tokenHash: newTokenHash,
                expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24), // 24 hours
            });
            await tokenRecord.save();

            res.status(200)
                .set("Content-Type", "application/json")
                .json({
                    status: "success",
                    data: {
                        accessToken: newAccessToken,
                        refreshToken: newRefreshToken,
                        expiresIn: 600, // 10 minutes in seconds
                    },
                });
        }
    );
});

authRouter.post("/reset/request", async (req, res) => {
    const validation = verifyUserValidation.validate(req.body);
    if (validation.error || !req.body)
        throw new AppError("Invalid payload", 400);

    const user = await UserModel.findOne({ email: validation.value.email });
    if (!user) throw new AppError("User not found", 404);

    const { _id, username, email } = user;

    const resetPassToken = jwt.sign(
        { _id, email },
        process.env.JWT_RESET_PASS_KEY,
        {
            expiresIn: "10m",
        }
    );

    const newResetPassToken = new ResetPassModel({
        userId: _id,
        credentialToken: resetPassToken,
        expiresIn: new Date(Date.now() + 1000 * 60 * 10),
    });

    await newResetPassToken.save();

    try {
        await resetPassEmail(username, email, resetPassToken);

        return res.status(200).json({
            status: "success",
            message: "Password reset link sent to email",
        });
    } catch (err) {
        throw new AppError("Failed to send reset link email", 500);
    }
});

authRouter.put("/reset/new-password", async (req, res) => {
    const validation = resetPassValidation.validate(req.body);
    if (validation.error || !req.body)
        throw new AppError("Invalid payload", 400);

    const resetPassToken = await ResetPassModel.findOne({
        credentialToken: validation.value.credentialToken,
    });
    if (!resetPassToken) throw new AppError("Reset pass token invalid", 401);

    jwt.verify(
        resetPassToken.credentialToken,
        process.env.JWT_RESET_PASS_KEY,
        async (err, decoded) => {
            if (err) {
                throw new AppError("Unauthorized", 401);
            }

            const { _id } = decoded;

            const user = await UserModel.findById(_id);
            if (!user) throw new AppError("User not found", 404);

            const newPassword = await bcrypt.hash(
                validation.value.password,
                10
            );
            await UserModel.updateOne({ _id }, { password: newPassword });

            await ResetPassModel.findByIdAndDelete(_id);

            res.status(200).set("Content-Type", "application/json").json({
                status: "success",
                message: "Password reset successfully",
            });
        }
    );
});

export default authRouter;
