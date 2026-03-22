const jwt = require("jsonwebtoken");
const { body } = require("express-validator");
const User = require("../models/User");
const env = require("../config/env");
const response = require("../utils/apiResponse");

const signToken = (userId) =>
  jwt.sign({ sub: userId }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });

// Validation rules exported for use in routes
const registerRules = [
  body("fullName")
    .trim()
    .notEmpty()
    .withMessage("Full name is required")
    .isLength({ max: 100 }),
  body("email")
    .isEmail()
    .withMessage("Valid email is required")
    .normalizeEmail(),
  body("password")
    .isLength({ min: 8 })
    .withMessage("Password must be at least 8 characters"),
];

const loginRules = [
  body("email")
    .isEmail()
    .withMessage("Valid email is required")
    .normalizeEmail(),
  body("password").notEmpty().withMessage("Password is required"),
];

// POST /api/auth/register
const register = async (req, res, next) => {
  try {
    const { fullName, email, password } = req.body;

    const existing = await User.findOne({ email });
    if (existing) {
      return response.conflict(
        res,
        "An account with this email already exists",
      );
    }

    const user = await User.create({ fullName, email, passwordHash: password });
    const token = signToken(user._id);

    return response.created(res, { user: user.toPublic(), token });
  } catch (err) {
    next(err);
  }
};

// POST /api/auth/login
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // Explicitly select passwordHash (field has select:false on schema)
    const user = await User.findOne({ email }).select("+passwordHash");
    if (!user || !(await user.comparePassword(password))) {
      return response.unauthorized(res, "Invalid email or password");
    }

    const token = signToken(user._id);
    return response.success(res, { user: user.toPublic(), token });
  } catch (err) {
    next(err);
  }
};

// GET /api/auth/me  [protected]
const getMe = (req, res) => {
  response.success(res, req.user.toPublic());
};

module.exports = { register, login, getMe, registerRules, loginRules };
