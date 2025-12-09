import multer from "multer";
import path from "path";
import fs from "fs";
import AppError from "../utils/AppError.js";

const directory = path.join(process.cwd(), "public/images");
if (!fs.existsSync(directory)) {
  fs.mkdirSync(directory, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, directory);
  },
  filename: (req, file, cb) => {
    const imagesName = `${Date.now()}-${file.originalname}`;
    cb(null, imagesName);
  },
});

const fileFilter = (req, file, cb) => {
  const allowedTypes = [
    "image/apng",
    "image/avif",
    "image/gif",
    "image/jpeg",
    "image/png",
    "image/svg+xml",
    "image/webp",
  ];
  if (!allowedTypes.includes(file.mimetype)) {
    cb(new AppError("File format not allowed!", 400), false);
  } else {
    cb(null, true);
  }
};

export const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 512000 },
});
