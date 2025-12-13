import express from "express";
import UserModel from "../models/User.model.js";
import CustomerModel from "../models/Customer.model.js";
import AppError from "../utils/AppError.js";
import authenticateTokenHandler from "../middlewares/authenticateToken.middleware.js";
import mongoose from "mongoose";
import ReportModel from "../models/CustomerReports.model.js";
import { postReportValidation } from "../validations/report.validation.js";
import { generateReportPDF } from "../services/exportReport.services.js";

const reportsRouter = express.Router();

reportsRouter.use(authenticateTokenHandler);

reportsRouter.get("/", async (req, res) => {
  const reports = await ReportModel.find().select("-__v");
  if (!reports) throw new AppError("Reports not found", 404);

  res.status(200).set("Content-Type", "application/json").json({
    status: "success",
    data: { reports },
  });
});

reportsRouter.get("/:id", async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id))
    throw new AppError("Invalid ID", 400);

  const user = await UserModel.findById(req.params.id);
  if (!user) throw new AppError("Report not found", 404);

  const reports = await ReportModel.find({ userId: req.params.id }).select(
    "-__v"
  );
  if (!reports) throw new AppError("Report not found", 404);

  res.status(200).set("Content-Type", "application/json").json({
    status: "success",
    data: { reports },
  });
});

reportsRouter.get("/export/:id", async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id))
    throw new AppError("Invalid ID", 400);

  const user = await UserModel.findById(req.params.id);
  if (!user) throw new AppError("Report not found", 404);

  const reports = await ReportModel.find({ userId: req.params.id }).select(
    "-__v"
  );
  if (!reports || reports.length === 0)
    throw new AppError("Report not found", 404);

  const formattedReport = await Promise.all(
    reports.map(async (report) => {
      const customer = await CustomerModel.findById(report.customerId).select(
        "-__v"
      );
      const { ID, name, email, phone } = customer;

      report.customerID = ID;
      report.customerName = name;
      report.customerEmail = email;
      report.customerPhone = phone;

      return report;
    })
  );

  generateReportPDF(formattedReport, res);
});

reportsRouter.post("/", async (req, res) => {
  const validation = postReportValidation.validate(req.body);
  if (validation.error || !req.body) throw new AppError("Invalid payload", 400);

  const { salesId, customerId, status } = validation.value;

  const user = await UserModel.findById(salesId);
  if (!user) throw new AppError("User not found", 404);

  const customer = await CustomerModel.findById(customerId);
  if (!customer) throw new AppError("Customer not found", 404);

  const newReport = new ReportModel({
    salesId,
    customerId,
  });

  const savedReport = await newReport.save();

  const nowDate = new Date();
  await CustomerModel.findByIdAndUpdate(customerId, {
    status,
    day: nowDate.getDate(),
    month: nowDate.toLocaleString("en-US", { month: "long" }),
    year: nowDate.getFullYear().toString(),
  });

  res
    .status(200)
    .set("Content-Type", "application/json")
    .json({
      status: "success",
      data: { reportId: savedReport._id },
    });
});

export default reportsRouter;
