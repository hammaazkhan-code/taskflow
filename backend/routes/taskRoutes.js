const express = require("express");
const { body, query } = require("express-validator");
const {
  listTasks,
  getTask,
  createTask,
  updateTask,
  deleteTask,
  getStats
} = require("../controllers/taskController");
const requireAuth = require("../middleware/authMiddleware");
const validate = require("../middleware/validate");

const router = express.Router();
const statuses = ["todo", "in-progress", "done"];
const priorities = ["low", "medium", "high"];
const editableFields = ["title", "description", "status", "priority", "category", "dueDate"];

function taskRules(optional) {
  return [
    body("title")
      [optional ? "optional" : "exists"]()
      .trim()
      .notEmpty()
      .withMessage("Title is required.")
      .isLength({ max: 120 })
      .withMessage("Title must be 120 characters or fewer."),
    body("description").optional().isString().isLength({ max: 2000 }).withMessage("Description is too long."),
    body("status").optional().isIn(statuses).withMessage("Choose a valid task status."),
    body("priority").optional().isIn(priorities).withMessage("Choose a valid priority."),
    body("category").optional().isString().trim().isLength({ max: 50 }).withMessage("Category must be 50 characters or fewer."),
    body("dueDate")
      .optional({ nullable: true })
      .isISO8601()
      .withMessage("Due date must be a valid date.")
  ];
}

router.use(requireAuth);
router.get(
  "/",
  [
    query("status").optional().isIn(statuses).withMessage("Choose a valid task status."),
    query("priority").optional().isIn(priorities).withMessage("Choose a valid priority."),
    query("sort").optional().isIn(["newest", "oldest", "dueDate", "priority"]).withMessage("Choose a valid sort order."),
    validate
  ],
  listTasks
);
router.get("/stats", getStats);
router.post("/", [...taskRules(false), validate], createTask);
router.get("/:id", getTask);
router.put("/:id", [...taskRules(true), validate], updateTask);
router.delete("/:id", deleteTask);

module.exports = router;
