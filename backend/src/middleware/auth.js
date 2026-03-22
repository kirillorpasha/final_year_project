const jwt = require("jsonwebtoken");
const env = require("../config/env");
const User = require("../models/User");
const { unauthorized } = require("../utils/apiResponse");

/**
 * Protect any route that requires authentication.
 *
 * Expects:  Authorization: Bearer <token>
 * Attaches: req.user (full Mongoose document)
 */
const protect = async (req, res, next) => {
  const header = req.headers.authorization;

  if (!header || !header.startsWith("Bearer ")) {
    return unauthorized(res, "No token provided");
  }

  const token = header.split(" ")[1];

  let decoded;
  try {
    decoded = jwt.verify(token, env.jwtSecret);
  } catch (err) {
    const message =
      err.name === "TokenExpiredError" ? "Token has expired" : "Invalid token";
    return unauthorized(res, message);
  }

  const user = await User.findById(decoded.sub);
  if (!user) {
    return unauthorized(res, "User belonging to this token no longer exists");
  }

  req.user = user;
  next();
};

module.exports = { protect };
