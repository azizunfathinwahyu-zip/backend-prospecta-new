import fs from "fs";
import mongoose from "mongoose";
import CustomerModel from "../models/Customer.model.js";
import dotenv from "dotenv";

dotenv.config();

const dbName = "prospecta";

await mongoose.connect(
  `mongodb+srv://ProspectaTeam:${process.env.MONGODB_ATLAS_PASS}@asahprospecta.jvdnblo.mongodb.net/${dbName}?appName=AsahProspecta`
);

const raw = fs.readFileSync("src/data/Data-Final-Fix.json", "utf8");
const data = JSON.parse(raw);

await CustomerModel.insertMany(data);

console.log("Uploaded successfully!");
process.exit();
