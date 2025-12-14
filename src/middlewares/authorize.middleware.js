import AppError from "../utils/AppError.js";

/**
 * Role-based authorization middleware
 * @param {...string} roles - Allowed roles (e.g., "admin", "sales")
 * @returns {Function} Express middleware function
 */
export default function authorize(...roles) {
    return (req, res, next) => {
        if (!req.user) {
            return next(new AppError("Unauthorized", 401));
        }

        if (!roles.includes(req.user.role)) {
            return next(
                new AppError("Forbidden: Insufficient permissions", 403)
            );
        }

        next();
    };
}
