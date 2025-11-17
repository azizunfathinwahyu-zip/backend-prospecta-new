import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import mongoose from "mongoose";
import authRouter from "./routes/auth.routes.js";
import courtsRouter from "./routes/court.routes.js";
import errorHandler from "./middlewares/errorHandler.middleware.js";

dotenv.config();

const app = express();
const PORT = 8080;
const dbName = "kourt";
const databaseUri = `mongodb+srv://david:${process.env.MONGODB_ATLAS_PASS}@kourt-server.awjvsmt.mongodb.net/${dbName}?appName=kourt-server`;

app.use(cors());
app.use(express.json());

async function startServer() {
  try {
    await mongoose.connect(databaseUri);
    console.log("Koneksi database berhasil!");

    app.use("/v1/auth", authRouter);
    app.use("/v1/courts", courtsRouter);
    app.use(errorHandler);

    app.listen(PORT, () => {
      console.log(`Server berjalan di port: ${PORT}`);
    });
  } catch (error) {
    console.error("Koneksi database gagal!", error);
  }
}

startServer();
