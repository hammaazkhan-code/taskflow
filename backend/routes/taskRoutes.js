const express = require("express");
const { body, query } = require("express-validator");
const {
  listTasks,
  getTask,
  createTask,
  updateTask,
  deleteTask,
  bulkUpdate,
  getStats
} = require("../controllers/taskController");
const requireAuth = require("../middleware/authMiddleware");
const validate = require("../middleware/validate");

const router = express.Router();
const statuses = ["todo", "in-progress", "done"];
const priorities = ["low", "medium", "high"];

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
      .withMessage("Due date must be a valid date."),
    body("tags").optional().isArray({ max: 8 }),
    body("estimatedMinutes").optional().isInt({ min: 0, max: 10080 }),
    body("pinned").optional().isBoolean(),
    body("archived").optional().isBoolean(),
    body("checklist").optional().isArray({ max: 30 }),
    body("recurrence").optional().isIn(["none", "daily", "weekly", "monthly"])
  ];
}

router.use(requireAuth);
router.get(
  "/",
  [
    query("status").optional().isIn(statuses).withMessage("Choose a valid task status."),
    query("priority").optional().isIn(priorities).withMessage("Choose a valid priority."),
    query("sort").optional().isIn(["newest", "oldest", "dueDate", "priority", "pinned"]).withMessage("Choose a valid sort order."),
    query("archived").optional().isIn(["true", "false"]),
    validate
  ],
  listTasks
);
router.get("/stats", getStats);
router.post(
  "/bulk",
  [
    body("ids").isArray({ min: 1 }).withMessage("Select at least one task."),
    body("status").optional().isIn(statuses).withMessage("Choose a valid task status."),
    body("priority").optional().isIn(priorities).withMessage("Choose a valid priority."),
    body("pinned").optional().isBoolean(),
    body("archived").optional().isBoolean(),
    validate
  ],
  bulkUpdate
);
router.post("/", [...taskRules(false), validate], createTask);
router.get("/:id", getTask);
router.put("/:id", [...taskRules(true), validate], updateTask);
router.delete("/:id", deleteTask);

module.exports = router;
