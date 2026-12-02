function notFound(req, res) {
  res.status(404).json({ message: "Route not found." });
}

function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);

  if (error.message === "This origin is not allowed by CORS.") {
    return res.status(403).json({ message: error.message });
  }
  if (error.code === 11000) {
    return res.status(409).json({ message: "An account with that email already exists." });
  }
  if (error.name === "ValidationError" || error.name === "CastError") {
    return res.status(400).json({ message: error.message });
  }
  if (error.type === "entity.parse.failed") {
    return res.status(400).json({ message: "Request body must be valid JSON." });
  }

  console.error(error);
  return res.status(500).json({ message: "An unexpected server error occurred." });
}

module.exports = { notFound, errorHandler };
