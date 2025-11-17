export default function errorHandler(err, req, res, next) {
  return res
    .status(err.statusCode || 500)
    .set("Content-Type", "application/json")
    .json({
      status: "fail",
      message: err.message || "Something went wrong on the server",
    });
}
