import mongoose from "mongoose";

const courtSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
    },
    courtType: {
      type: String,
      required: [true, "Court Type is required"],
    },
    address: {
      type: String,
      required: [true, "Address is required"],
    },
    contact: {
      type: String,
      required: [true, "Contact is required"],
    },
  },
  { timestamps: true }
);

const CourtSchema = mongoose.model("courts", courtSchema, "courts");
export default CourtSchema;
