import express from "express";
import UserModel from "../models/User.model.js";
import CustomerModel from "../models/Customer.model.js";
import AppError from "../utils/AppError.js";
import authenticateTokenHandler from "../middlewares/authenticateToken.middleware.js";
import authorize from "../middlewares/authorize.middleware.js";
import mongoose from "mongoose";
import ReportModel from "../models/CustomerReports.model.js";
import {
  postReportValidation,
  putReportValidation,
} from "../validations/report.validation.js";
import { generateReportPDF } from "../services/exportReport.services.js";

const reportsRouter = express.Router();

reportsRouter.use(authenticateTokenHandler);

reportsRouter.get("/", async (req, res) => {
  const reports = await ReportModel.find().select("-__v").populate({
    path: "customerId",
    select: "name phone status",
  });
  if (!reports) throw new AppError("Reports not found", 404);

  const customers = await CustomerModel.find().select("-__v");

  const contactedCustomers = customers.filter(
    (customer) =>
      customer.status === "accepted" || customer.status === "rejected"
  ).length;

  const acceptedCustomers = customers.filter(
    (customer) => customer.status === "accepted"
  ).length;
  const rejectedCustomers = customers.filter(
    (customer) => customer.status === "rejected"
  ).length;

  const reportsWithCustomer = reports.map((report) => {
    const reportObj = report.toObject();
    return {
      _id: reportObj._id,
      salesId: reportObj.salesId,
      customerId: reportObj.customerId?._id || reportObj.customerId,
      customer: reportObj.customerId
        ? {
            name: reportObj.customerId.name,
            phone: reportObj.customerId.phone,
            status: reportObj.customerId.status,
          }
        : null,
      createdAt: reportObj.createdAt,
      updatedAt: reportObj.updatedAt,
    };
  });

  res
    .status(200)
    .set("Content-Type", "application/json")
    .json({
      status: "success",
      data: {
        contactedCustomers,
        acceptedCustomers,
        rejectedCustomers,
        reports: reportsWithCustomer,
      },
    });
});

reportsRouter.get("/export/global", authorize("admin"), async (req, res) => {
  const reports = await ReportModel.find().select("-__v");
  if (!reports || reports.length === 0)
    throw new AppError("Report not found", 404);

  const formattedReport = await Promise.all(
    reports.map(async (report) => {
      const reportObj = report.toObject();
      
      // Ambil data customer
      const customer = await CustomerModel.findById(reportObj.customerId).select("-__v");
      
      // TAMBAHKAN PENGECEKAN INI:
      if (!customer) {
        // Jika customer tidak ditemukan, berikan nilai default atau skip
        reportObj.customerID = "N/A";
        reportObj.customerName = "Unknown Customer";
        reportObj.status = "unknown";
        reportObj.contactingDate = null;
        return reportObj;
      }

      // Jika customer ditemukan, baru lakukan destructuring
      const { ID, name, email, phone, status, day, month, year } = customer;

      reportObj.customerID = ID;
      reportObj.customerName = name;
      reportObj.customerEmail = email;
      reportObj.customerPhone = phone;
      reportObj.status = status;
      reportObj.contactingDate = new Date(`${month} ${day}, ${year}`);

      return reportObj;
    })
  );
  
  generateReportPDF(formattedReport, res);
});

reportsRouter.get("/export/:id", async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id))
    throw new AppError("Invalid ID", 400);

  const user = await UserModel.findById(req.params.id);
  if (!user) throw new AppError("Report not found", 404);

  const reports = await ReportModel.find({ salesId: req.params.id }).select(
    "-__v"
  );
  if (!reports || reports.length === 0)
    throw new AppError("Report not found", 404);

  const formattedReport = await Promise.all(
    reports.map(async (report) => {
      const customer = await CustomerModel.findById(report.customerId).select(
        "-__v"
      );
      const { ID, name, email, phone, status, day, month, year } = customer;

      report.customerID = ID;
      report.customerName = name;
      report.customerEmail = email;
      report.customerPhone = phone;
      report.status = status;
      report.contactingDate = new Date(`${month} ${day}, ${year}`);

      return report;
    })
  );
  generateReportPDF(formattedReport, res);
});

reportsRouter.get("/:id", async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id))
    throw new AppError("Invalid ID", 400);

  const user = await UserModel.findById(req.params.id);
  if (!user) throw new AppError("Report not found", 404);

  const reports = await ReportModel.find({ salesId: req.params.id })
    .select("-__v")
    .populate({
      path: "customerId",
      select: "name phone status",
    });
  if (!reports) throw new AppError("Report not found", 404);

  const customers = await Promise.all(
    reports.map((report) =>
      report.customerId ? Promise.resolve(report.customerId) : null
    )
  ).then((results) => results.filter(Boolean));

  const contactedCustomers = reports.length;
  const acceptedCustomers = customers.filter(
    (customer) => customer.status === "accepted"
  ).length;
  const rejectedCustomers = customers.filter(
    (customer) => customer.status === "rejected"
  ).length;

  const reportsWithCustomer = reports.map((report) => {
    const reportObj = report.toObject();
    return {
      _id: reportObj._id,
      salesId: reportObj.salesId,
      customerId: reportObj.customerId?._id || reportObj.customerId,
      customer: reportObj.customerId
        ? {
            name: reportObj.customerId.name,
            phone: reportObj.customerId.phone,
            status: reportObj.customerId.status,
          }
        : null,
      createdAt: reportObj.createdAt,
      updatedAt: reportObj.updatedAt,
    };
  });

  res
    .status(200)
    .set("Content-Type", "application/json")
    .json({
      status: "success",
      data: {
        contactedCustomers,
        acceptedCustomers,
        rejectedCustomers,
        reports: reportsWithCustomer,
      },
    });
});

reportsRouter.post("/", async (req, res) => {
  const validation = postReportValidation.validate(req.body);
  if (validation.error || !req.body) throw new AppError("Invalid payload", 400);

  const { salesId, customerId, status } = validation.value;

  const user = await UserModel.findById(salesId);
  if (!user) throw new AppError("User not found", 404);

  const customer = await CustomerModel.findById(customerId);
  if (!customer) throw new AppError("Customer not found", 404);

  const savedReport = await ReportModel.findOneAndUpdate(
    { salesId, customerId },
    {
      $set: {
        salesId,
        customerId,
      },
    },
    {
      upsert: true,
      new: true,
      setDefaultsOnInsert: true,
    }
  );

  const nowDate = new Date();
  await CustomerModel.findByIdAndUpdate(customerId, {
    status,
    day: nowDate.getDate(),
    month: nowDate.toLocaleString("en-US", { month: "short" }).toLowerCase(),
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

reportsRouter.put("/:id", async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id))
    throw new AppError("Invalid ID", 400);

  const validation = putReportValidation.validate(req.body);
  if (validation.error || !req.body) throw new AppError("Invalid payload", 400);

  const { status } = validation.value;

  const report = await ReportModel.findById(req.params.id);
  if (!report) throw new AppError("Report not found", 404);

  const customer = await CustomerModel.findById(report.customerId);
  if (!customer) throw new AppError("Customer not found", 404);

  const nowDate = new Date();
  await CustomerModel.findByIdAndUpdate(report.customerId, {
    status,
    day: nowDate.getDate(),
    month: nowDate.toLocaleString("en-US", { month: "long" }),
    year: nowDate.getFullYear().toString(),
  });

  res.status(200).set("Content-Type", "application/json").json({
    status: "success",
    message: "Report updated successfully",
  });
});

export default reportsRouter;
