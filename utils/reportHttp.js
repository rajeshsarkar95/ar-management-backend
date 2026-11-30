class ApiError extends Error {
  constructor(status, message, fields) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}
const asyncHandler = (handler) => (req, res, next) =>
  Promise.resolve(handler(req, res, next)).catch(next);

function errorHandler(error, req, res, next) {
  if (error instanceof ApiError) {
    return res.status(error.status).json({ error: error.message, fields: error.fields });
  }
  if (error.type && error.status >= 400 && error.status < 500) {
    return res.status(error.status).json({ error: "Invalid request body." });
  }
  console.error(error);
  res.status(500).json({ error: "Something went wrong." });
}

module.exports = { ApiError, asyncHandler, errorHandler };
