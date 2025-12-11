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
    campaign: Number,
    poutcome: String,
    phone: String,
    email: String,
    probability: Number,
  },
  { timestamps: true }
);

const CustomerModel = mongoose.model("customers", customerSchema, "customers");
export default CustomerModel;