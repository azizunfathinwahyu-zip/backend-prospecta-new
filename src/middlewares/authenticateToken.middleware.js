import UserModel from "../models/User.model.js";
import AppError from "../utils/AppError.js";
import jwt from "jsonwebtoken";

export default async function authenticateTokenHandler(req, res, next) {
    const token =
        req.cookies?.accessToken ||
        (req.headers.authorization?.startsWith("Bearer ")
            ? req.headers.authorization.split(" ")[1]
            : null);

    if (!token) {
        return next(new AppError("Unauthorized", 401));
    }

    jwt.verify(token, process.env.JWT_ACCESS_KEY, async (err, decoded) => {
        if (err) {
            return next(new AppError("Unauthorized", 401));
        }

        const user = await UserModel.findById(decoded._id);
        if (!user) {
            return next(new AppError("Unauthorized", 401));
        }

        req.user = {
            _id: user._id,
            username: user.username,
            email: user.email,
            role: user.role,
            image: user.image,
        };

        next();
    });
}
