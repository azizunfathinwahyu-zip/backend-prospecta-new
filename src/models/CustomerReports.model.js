import mongoose from "mongoose";

const customerReportsSchema = new mongoose.Schema(
  {
    salesId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "users",
      required: true,
    },
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "customers",
      required: true,
    },
  },
  { timestamps: true }
);

const CustomerReportsModel = mongoose.model(
  "customerReports",
  customerReportsSchema,
  "customerReports"
);
export default CustomerReportsModel;
