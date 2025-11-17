import UserModel from "../models/User.model.js";
import AppError from "../utils/AppError.js";
import jwt from "jsonwebtoken";

export default function authenticateTokenHandler(req, res, next) {
  if (req.headers.authorization == null || req.headers.authorization == "") {
    return next(new AppError("Unauthorized", 401));
  }

  const token = req.headers.authorization.split(" ")[1];

  jwt.verify(token, process.env.JWT_ACCESS_KEY, async (err, decoded) => {
    if (err) {
      return next(new AppError("Unauthorized", 401));
    }

    const isUserRegistered = !!(await UserModel.findById({
      _id: decoded._id,
    }));
    if (!isUserRegistered) return next(new AppError("Unauthorized", 401));

    next();
  });
}
