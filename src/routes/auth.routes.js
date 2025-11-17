import express from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import {
  userLoginValidation,
  userRegisterValidation,
  refreshTokenValidation,
} from "../validations/user.validation.js";
import UserModel from "../models/User.model.js";
import AuthTokenModel from "../models/AuthToken.model.js";
import AppError from "../utils/AppError.js";

const authRouter = express.Router();

authRouter.post("/register", async (req, res) => {
  const validation = userRegisterValidation.validate(req.body);
  if (validation.error || !req.body) throw new AppError("Invalid payload", 400);

  const isUserRegistered = !!(await UserModel.findOne({
    email: validation.value.email,
  }));
  if (isUserRegistered) throw new AppError("User registered", 409);

  const hashedPassword = await bcrypt.hash(validation.value.password, 10);

  const newUser = new UserModel({
    username: validation.value.username,
    email: validation.value.email,
    password: hashedPassword,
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

  const { _id, username, email, password } = user;

  const isPasswordCorrect = await bcrypt.compare(
    validation.value.password,
    password
  );
  if (!isPasswordCorrect) throw new AppError("Invalid email or password", 401);

  const accessToken = jwt.sign(
    { _id, username, email },
    process.env.JWT_ACCESS_KEY,
    { expiresIn: "10m" }
  );
  const refreshToken = jwt.sign(
    { _id, username, email },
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

authRouter.post("/refresh", async (req, res) => {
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

export default authRouter;
