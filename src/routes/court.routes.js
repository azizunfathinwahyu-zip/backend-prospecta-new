import express from "express";
import { courtValidation } from "../validations/courts.validation.js";
import CourtSchema from "../models/Courts.model.js";
import AppError from "../utils/AppError.js";
import authenticateTokenHandler from "../middlewares/authenticateToken.middleware.js";
import mongoose from "mongoose";

const courtsRouter = express.Router();

courtsRouter.use(authenticateTokenHandler);

courtsRouter.get("/", async (req, res) => {
  const courtList = await CourtSchema.find();

  res
    .status(200)
    .set("Content-Type", "application/json")
    .json({
      status: "success",
      data: { courts: courtList },
    });
});

courtsRouter.get("/:id", async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id))
    throw new AppError("Invalid ID", 400);

  const court = await CourtSchema.findById(req.params.id);
  if (!court) throw new AppError("Court not found", 404);

  res.status(200).set("Content-Type", "application/json").json({
    status: "success",
    data: { court },
  });
});

courtsRouter.post("/", async (req, res) => {
  const validation = courtValidation.validate(req.body);
  if (validation.error || !req.body) throw new AppError("Invalid payload", 400);

  const { name, courtType, address, contact } = validation.value;

  const newCourt = new CourtSchema({
    name,
    courtType,
    address,
    contact,
  });

  const saveCourt = await newCourt.save();

  res
    .status(200)
    .set("Content-Type", "application/json")
    .json({
      status: "success",
      data: { courtsId: saveCourt._id },
    });
});

courtsRouter.put("/:id", async (req, res) => {
  const validation = courtValidation.validate(req.body);
  if (validation.error || !req.body) throw new AppError("Invalid payload", 400);

  const { name, courtType, address, contact } = validation.value;

  const updatedCourt = await CourtSchema.findByIdAndUpdate(
    req.params.id,
    { name, courtType, address, contact },
    { new: true }
  );

  if (!updatedCourt) throw new AppError("Court not found", 404);

  res.status(200).set("Content-Type", "application/json").json({
    status: "success",
    message: "Court updated successfully",
  });
});

courtsRouter.delete("/:id", async (req, res) => {
  const deleteCourt = await CourtSchema.findByIdAndDelete(req.params.id);

  if (!deleteCourt) throw new AppError("Court not found", 404);

  res.status(200).set("Content-Type", "application/json").json({
    status: "success",
    message: "Court deleted successfully",
  });
});

export default courtsRouter;
