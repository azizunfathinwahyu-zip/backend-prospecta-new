import mongoose from "mongoose";

const customerSchema = new mongoose.Schema(
  {
    ID: {
      type: String,
      required: [true, "ID is required"],
      unique: true,
      index: true,
    },
    name: String,
    age: Number,
    job: String,
    marital: String,
    education: String,
    day: Number,
    month: String,
    year: String,
    phone: String,
    email: String,
    status: String,
    activeLead: Number,
    probability: Number,
  },
  { timestamps: true }
);

const CustomerModel = mongoose.model("customers", customerSchema, "customers");
export default CustomerModel;
