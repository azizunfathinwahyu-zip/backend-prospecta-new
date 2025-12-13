import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import mongoose from "mongoose";
import authRouter from "./routes/auth.routes.js";
import usersRouter from "./routes/users.routes.js";
import reportsRouter from "./routes/reports.routes.js";
import customersRouter from "./routes/customers.routes.js";
import errorHandler from "./middlewares/errorHandler.middleware.js";
import dashboardRouter from "./routes/dashboard.routes.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 8080;
const dbName = "prospecta";
const databaseUri = `mongodb+srv://ProspectaTeam:${process.env.MONGODB_ATLAS_PASS}@asahprospecta.jvdnblo.mongodb.net/${dbName}?appName=AsahProspecta`;

app.use(cors());
app.use(express.json());
app.use("/images", express.static("public/images"));

async function startServer() {
  try {
    await mongoose.connect(databaseUri);
    console.log("Koneksi database berhasil!");

    app.use("/v1/auth", authRouter);
    app.use("/v1/users", usersRouter);
    app.use("/v1/reports", reportsRouter);
    app.use("/v1/customers", customersRouter);
    app.use("/v1/analytics", dashboardRouter);
    app.use(errorHandler);

    app.listen(PORT, () => {
      console.log(`Server berjalan di port: ${PORT}`);
    });
  } catch (error) {
    console.error("Koneksi database gagal!", error);
  }
}

startServer();
