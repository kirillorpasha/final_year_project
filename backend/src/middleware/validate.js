const { validationResult } = require("express-validator");
const { unprocessable } = require("../utils/apiResponse");

/**
 * Runs after express-validator rules.
 * Returns 422 with structured errors if validation failed; otherwise calls next().
 */
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    const formatted = errors.array().map((e) => ({
      field: e.path,
      message: e.msg,
    }));
    return unprocessable(res, "Validation failed", formatted);
  }

  next();
};

module.exports = { handleValidationErrors };
