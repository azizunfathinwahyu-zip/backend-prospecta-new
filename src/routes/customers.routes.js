import express from "express";
import AppError from "../utils/AppError.js";
import authenticateTokenHandler from "../middlewares/authenticateToken.middleware.js";
import CustomerModel from "../models/Customer.model.js";
import mongoose from "mongoose";

const customersRouter = express.Router();

// customersRouter.use(authenticateTokenHandler);

customersRouter.get("/", async (req, res) => {
  const customers = await CustomerModel.find().select("-__v");
  if (!customers) throw new AppError("Customer not found", 404);

  res.status(200).set("Content-Type", "application/json").json({
    status: "success",
    data: { customers },
  });
});

customersRouter.get("/:id", async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id))
    throw new AppError("Invalid ID", 400);

  const customer = await CustomerModel.findById(req.params.id).select("-__v");
  if (!customer) throw new AppError("Customer not found", 404);

  res.status(200).set("Content-Type", "application/json").json({
    status: "success",
    data: { customer },
  });
});

export default customersRouter;
