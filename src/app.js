import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import mongoose from "mongoose";

import authRouter from "./routes/auth.routes.js";
import usersRouter from "./routes/users.routes.js";
import reportsRouter from "./routes/reports.routes.js";
import customersRouter from "./routes/customers.routes.js";
import dashboardRouter from "./routes/dashboard.routes.js";
import errorHandler from "./middlewares/errorHandler.middleware.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 8080;

const dbName = "prospecta";
const databaseUri = `mongodb+srv://ProspectaTeam:${process.env.MONGODB_ATLAS_PASS}@asahprospecta.jvdnblo.mongodb.net/${dbName}?retryWrites=true&w=majority`;

app.use(cors());
app.use(express.json());
app.use("/images", express.static("public/images"));

app.get("/", (req, res) => {
  res.status(200).send("API is running 🚀");
});

app.use("/v1/auth", authRouter);
app.use("/v1/users", usersRouter);
app.use("/v1/reports", reportsRouter);
app.use("/v1/customers", customersRouter);
app.use("/v1/analytics", dashboardRouter);

app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

mongoose
  .connect(databaseUri)
  .then(() => {
    console.log("MongoDB connected");
  })
  .catch((error) => {
    console.error("MongoDB connection error:", error.message);
  });
