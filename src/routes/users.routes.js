import express from "express";
import UserModel from "../models/User.model.js";
import AppError from "../utils/AppError.js";
import authenticateTokenHandler from "../middlewares/authenticateToken.middleware.js";
import mongoose from "mongoose";
import {
  postUserValidation,
  putUserValidation,
} from "../validations/user.validation.js";
import { upload } from "../services/uploadImage.services.js";

const usersRouter = express.Router();

usersRouter.use(authenticateTokenHandler);

usersRouter.get("/", async (req, res) => {
  const users = await UserModel.find();
  if (!users) throw new AppError("Users not found", 404);

  const userList = users.map((user) => {
    const imageUrl = user.image
      ? `${req.protocol}://${req.get("host")}/images/${user.image}`
      : null;

    const { _id, username, email, role } = user;

    return { _id, username, email, role, imageUrl };
  });

  res
    .status(200)
    .set("Content-Type", "application/json")
    .json({
      status: "success",
      data: { users: userList },
    });
});

usersRouter.get("/:id", async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id))
    throw new AppError("Invalid ID", 400);

  const user = await UserModel.findById(req.params.id);
  if (!user) throw new AppError("User not found", 404);

  const imageUrl = user.image
    ? `${req.protocol}://${req.get("host")}/images/${user.image}`
    : null;

  const { _id, username, email, role } = user;

  res
    .status(200)
    .set("Content-Type", "application/json")
    .json({
      status: "success",
      data: { user: { _id, username, email, role, imageUrl } },
    });
});

usersRouter.post("/", upload.single("image"), async (req, res) => {
  const validation = postUserValidation.validate(req.body);
  if (validation.error || !req.body) throw new AppError("Invalid payload", 400);

  const { username, email, password, role } = validation.value;

  const newUser = new UserModel({
    username,
    email,
    password,
    role,
    image: req.file ? req.file.filename : "",
  });

  const savedUser = await newUser.save();

  res
    .status(200)
    .set("Content-Type", "application/json")
    .json({
      status: "success",
      data: { userId: savedUser._id },
    });
});

usersRouter.put("/:id", upload.single("image"), async (req, res) => {
  const validation = putUserValidation.validate(req.body);
  if (validation.error || !req.body) throw new AppError("Invalid payload", 400);

  const { username, email, password, role, image } = validation.value;

  const updatedUser = await UserModel.findByIdAndUpdate(
    req.params.id,
    { username, email, password, role, image },
    { new: true }
  );

  if (!updatedUser) throw new AppError("User not found", 404);
  res.status(200).set("Content-Type", "application/json").json({
    status: "success",
    message: "User updated successfully",
  });
});

usersRouter.delete("/:id", async (req, res) => {
  const deleteUser = await UserModel.findByIdAndDelete(req.params.id);

  if (!deleteUser) throw new AppError("User not found", 404);

  res.status(200).set("Content-Type", "application/json").json({
    status: "success",
    message: "User deleted successfully",
  });
});

export default usersRouter;
