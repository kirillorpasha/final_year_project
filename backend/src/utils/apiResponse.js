/**
 * Standardised API response helpers.
 * All endpoints must use these to ensure a consistent JSON contract.
 */

const success = (res, data, statusCode = 200) =>
  res.status(statusCode).json({ success: true, data });

const created = (res, data) => success(res, data, 201);

const error = (res, message, statusCode = 500, errors = null) => {
  const body = { success: false, message };
  if (errors) body.errors = errors;
  return res.status(statusCode).json(body);
};

const notFound = (res, message = "Resource not found") =>
  error(res, message, 404);

const unauthorized = (res, message = "Unauthorised") =>
  error(res, message, 401);

const forbidden = (res, message = "Forbidden") => error(res, message, 403);

const conflict = (res, message = "Conflict") => error(res, message, 409);

const unprocessable = (res, message = "Validation error", errors = null) =>
  error(res, message, 422, errors);

const badRequest = (res, message = "Bad request") => error(res, message, 400);

module.exports = {
  success,
  created,
  error,
  notFound,
  unauthorized,
  forbidden,
  conflict,
  unprocessable,
  badRequest,
};
