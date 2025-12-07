import express from "express";
import UserModel from "../models/User.model.js";
import AppError from "../utils/AppError.js";
import authenticateTokenHandler from "../middlewares/authenticateToken.middleware.js";
import mongoose from "mongoose";

const usersRouter = express.Router();

usersRouter.use(authenticateTokenHandler);

usersRouter.get("/:id", async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id))
    throw new AppError("Invalid ID", 400);

  const user = await UserModel.findById(req.params.id);
  if (!user) throw new AppError("User not found", 404);

  res.status(200).set("Content-Type", "application/json").json({
    status: "success",
    data: { user },
  });
});

// usersRouter.post("/", async (req, res) => {
//   const validation = courtValidation.validate(req.body);
//   if (validation.error || !req.body) throw new AppError("Invalid payload", 400);

//   const { name, courtType, address, contact } = validation.value;

//   const newCourt = new CourtSchema({
//     name,
//     courtType,
//     address,
//     contact,
//   });

//   const saveCourt = await newCourt.save();

//   res
//     .status(200)
//     .set("Content-Type", "application/json")
//     .json({
//       status: "success",
//       data: { courtsId: saveCourt._id },
//     });
// });

// usersRouter.put("/:id", async (req, res) => {
//   const validation = courtValidation.validate(req.body);
//   if (validation.error || !req.body) throw new AppError("Invalid payload", 400);

//   const { name, courtType, address, contact } = validation.value;

//   const updatedCourt = await CourtSchema.findByIdAndUpdate(
//     req.params.id,
//     { name, courtType, address, contact },
//     { new: true }
//   );

//   if (!updatedCourt) throw new AppError("Court not found", 404);

//   res.status(200).set("Content-Type", "application/json").json({
//     status: "success",
//     message: "Court updated successfully",
//   });
// });

// usersRouter.delete("/:id", async (req, res) => {
//   const deleteCourt = await CourtSchema.findByIdAndDelete(req.params.id);

//   if (!deleteCourt) throw new AppError("Court not found", 404);

//   res.status(200).set("Content-Type", "application/json").json({
//     status: "success",
//     message: "Court deleted successfully",
//   });
// });

export default usersRouter;
