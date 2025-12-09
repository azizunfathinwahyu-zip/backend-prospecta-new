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
import nodemailer from "nodemailer";
import { upload } from "../services/uploadImage.services.js";

const authRouter = express.Router();

authRouter.post("/register", upload.single("image"), async (req, res) => {
  const validation = userRegisterValidation.validate(req.body);
  if (validation.error || !req.body) throw new AppError("Invalid payload", 400);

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
  if (validation.error || !req.body) throw new AppError("Invalid payload", 400);

  const user = await UserModel.findOne({ email: validation.value.email });

  if (!user) throw new AppError("Invalid email or password", 401);

  const { _id, username, email, role, password } = user;

  const isPasswordCorrect = await bcrypt.compare(
    validation.value.password,
    password
  );
  if (!isPasswordCorrect) throw new AppError("Invalid email or password", 401);

  const accessToken = jwt.sign(
    { _id, username, email, role },
    process.env.JWT_ACCESS_KEY,
    { expiresIn: "10m" }
  );
  const refreshToken = jwt.sign(
    { _id, username, email, role },
    process.env.JWT_REFRESH_KEY,
    { expiresIn: "7d" }
  );

  const newRefreshToken = new AuthTokenModel({
    userId: _id,
    token: refreshToken,
    expiresIn: new Date(Date.now() + 1000 * 60 * 60 * 24 * 7),
  });

  await newRefreshToken.save();

  res.status(200).set("Content-Type", "application/json").json({
    status: "success",
    data: { accessToken, refreshToken },
  });
});

authRouter.post("/refresh-token", async (req, res) => {
  const validation = refreshTokenValidation.validate(req.body);
  if (validation.error || !req.body) throw new AppError("Invalid payload", 400);

  const refreshToken = await AuthTokenModel.findOne({
    token: validation.value.token,
  });
  if (!refreshToken) throw new AppError("Refresh token invalid", 401);

  jwt.verify(
    refreshToken.token,
    process.env.JWT_REFRESH_KEY,
    async (err, decoded) => {
      if (err) {
        throw new AppError("Unauthorized", 401);
      }

      const { _id, username, email } = decoded;

      const isUserRegistered = !!(await UserModel.findById({
        _id,
      }));
      if (!isUserRegistered) throw new AppError("Unauthorized", 401);

      const accessToken = jwt.sign(
        { _id, username, email },
        process.env.JWT_ACCESS_KEY,
        { expiresIn: "10m" }
      );

      res.status(200).set("Content-Type", "application/json").json({
        status: "success",
        data: { accessToken },
      });
    }
  );
});

authRouter.post("/reset/request", async (req, res) => {
  const validation = verifyUserValidation.validate(req.body);
  if (validation.error || !req.body) throw new AppError("Invalid payload", 400);

  const user = await UserModel.findOne({ email: validation.value.email });

  if (!user) throw new AppError("User not found", 404);

  let transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.TRANSPORTER_USER,
      pass: process.env.TRANSPORTER_PASS,
    },
  });

  let mailOptions = {
    from: "noreply@gmail.com",
    to: "beckham44997@gmail.com",
    subject: "Reset Your Account Password",
    html: `<h2>Prospecta Password Reset</h2>
      <p>We've received your request to reset your password. Please click the link below to complete the reset.</p>
      <a href="${process.env.FRONTEND_URL}/auth/reset-password?email=${validation.value.email}"
      style="
          display: inline-block;
          padding: 10px 20px;
          background-color: #330099;
          color: #ffffff;
          text-decoration: none;
          border-radius: 6px;
          font-size: 16px;
          font-weight: bold;
          text-align: center;
          font-family: Arial, sans-serif;
      ">
      Reset Password
    </a>
    <p>This link is valid for a single use and expires in 24 hours.</p>`,
  };

  try {
    await transporter.sendMail(mailOptions);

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
  if (validation.error || !req.body) throw new AppError("Invalid payload", 400);

  const user = await UserModel.findOne({ email: validation.value.email });
  if (!user) throw new AppError("User not found", 404);

  const { _id, email } = user;

  const newPassword = await bcrypt.hash(validation.value.newPassword, 10);
  await UserModel.updateOne({ _id }, { password: newPassword });

  await UserOtpModel.deleteOne({ email });

  res.status(200).set("Content-Type", "application/json").json({
    status: "success",
    message: "Password reset successfully",
  });
});

export default authRouter;
