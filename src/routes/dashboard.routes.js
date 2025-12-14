import express from "express";
import AppError from "../utils/AppError.js";
import authenticateTokenHandler from "../middlewares/authenticateToken.middleware.js";
import CustomerModel from "../models/Customer.model.js";

const dashboardRouter = express.Router();

dashboardRouter.use(authenticateTokenHandler);

dashboardRouter.get("/dashboard", async (req, res) => {
  const customers = await CustomerModel.find().select("-__v");
  if (!customers) throw new AppError("Customer not found", 404);

  const acceptedCustomers = customers.filter(
    (customer) => customer.status === "accepted"
  ).length;

  const totalCustomers = customers.length;

  const highPriorityLeads = customers.filter(
    (customer) => customer.probability >= 0.7
  ).length;

  const contactedCustomers = customers.filter(
    (customer) =>
      customer.status === "rejected" || customer.status === "accepted"
  ).length;

  const conversionRate = `${(
    (acceptedCustomers / totalCustomers) *
    100
  ).toFixed(1)}%`;

  const endDate = new Date().toLocaleDateString("en-CA", {
    timeZone: "Asia/Jakarta",
  });

  const startDate = new Date(
    Date.now() - 90 * 24 * 60 * 60 * 1000
  ).toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });

  const dailyCustomerStatusTrend = await CustomerModel.aggregate([
    {
      $addFields: {
        monthNumber: {
          $switch: {
            branches: [
              { case: { $eq: ["$month", "jan"] }, then: "01" },
              { case: { $eq: ["$month", "feb"] }, then: "02" },
              { case: { $eq: ["$month", "mar"] }, then: "03" },
              { case: { $eq: ["$month", "apr"] }, then: "04" },
              { case: { $eq: ["$month", "may"] }, then: "05" },
              { case: { $eq: ["$month", "jun"] }, then: "06" },
              { case: { $eq: ["$month", "jul"] }, then: "07" },
              { case: { $eq: ["$month", "aug"] }, then: "08" },
              { case: { $eq: ["$month", "sep"] }, then: "09" },
              { case: { $eq: ["$month", "oct"] }, then: "10" },
              { case: { $eq: ["$month", "nov"] }, then: "11" },
              { case: { $eq: ["$month", "dec"] }, then: "12" },
            ],
            default: "01",
          },
        },
      },
    },

    {
      $addFields: {
        date: {
          $concat: [
            "$year",
            "-",
            "$monthNumber",
            "-",
            {
              $cond: [
                { $lt: ["$day", 10] },
                { $concat: ["0", { $toString: "$day" }] },
                { $toString: "$day" },
              ],
            },
          ],
        },
      },
    },

    {
      $match: {
        date: { $gte: startDate, $lte: endDate },
      },
    },

    {
      $group: {
        _id: { date: "$date", status: "$status" },
        count: { $sum: 1 },
      },
    },

    {
      $group: {
        _id: "$_id.date",
        statuses: {
          $push: { status: "$_id.status", count: "$count" },
        },
      },
    },

    {
      $project: {
        _id: 0,
        date: "$_id",
        ready: {
          $sum: {
            $map: {
              input: "$statuses",
              as: "s",
              in: {
                $cond: [{ $eq: ["$$s.status", "ready"] }, "$$s.count", 0],
              },
            },
          },
        },
        accepted: {
          $sum: {
            $map: {
              input: "$statuses",
              as: "s",
              in: {
                $cond: [{ $eq: ["$$s.status", "accepted"] }, "$$s.count", 0],
              },
            },
          },
        },
        rejected: {
          $sum: {
            $map: {
              input: "$statuses",
              as: "s",
              in: {
                $cond: [{ $eq: ["$$s.status", "rejected"] }, "$$s.count", 0],
              },
            },
          },
        },
      },
    },

    { $sort: { date: 1 } },
  ]);

  const activeLeads = customers.filter(
    (customer) => customer.activeLead === 1
  ).length;

  const nonActiveLeads = customers.filter(
    (customer) => customer.activeLead === 0
  ).length;

  const topLeadsCustomer = customers
    .sort((a, b) => b.probability - a.probability)
    .slice(0, 5);

  res.status(200).set("Content-Type", "application/json").json({
    status: "success",
    data: {
      totalCustomers,
      highPriorityLeads,
      contactedCustomers,
      conversionRate,
      dailyCustomerStatusTrend,
      activeLeads,
      nonActiveLeads,
      topLeadsCustomer,
    },
  });
});

export default dashboardRouter;
