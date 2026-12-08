function errorHandler(error, request, response, next) {
  if (response.headersSent) return next(error);
  if (error.name === "ValidationError") {
    return response.status(400).json({
      message: Object.values(error.errors).map((entry) => entry.message).join("; "),
    });
  }
  if (error.name === "CastError") {
    return response.status(400).json({ message: "Invalid record ID or field value" });
  }
  if (error.code === 11000) {
    return response.status(409).json({ message: "A record with these details already exists" });
  }
  const status = error.status || 500;
  if (status >= 500) console.error(error);
  response.status(status).json({
    message: status >= 500 ? "Server error. Please try again." : error.message,
  });
}

module.exports = errorHandler;
