const express = require("express");
const { body } = require("express-validator");
const { register, login, getCurrentUser } = require("../controllers/authController");
const requireAuth = require("../middleware/authMiddleware");
const validate = require("../middleware/validate");

const router = express.Router();
const emailRule = body("email").isEmail().withMessage("Enter a valid email address.").normalizeEmail();

router.post(
  "/register",
  [
    body("name").trim().isLength({ min: 2, max: 80 }).withMessage("Name must be 2 to 80 characters."),
    emailRule,
    body("password").isLength({ min: 6 }).withMessage("Password must be at least 6 characters."),
    validate
  ],
  register
);
router.post(
  "/login",
  [emailRule, body("password").notEmpty().withMessage("Password is required."), validate],
  login
);
router.get("/me", requireAuth, getCurrentUser);

module.exports = router;
