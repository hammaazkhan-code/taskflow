const mongoose = require("mongoose");
const Task = require("../models/Task");

const editableFields = ["title", "description", "status", "priority", "category", "dueDate", "tags", "estimatedMinutes", "pinned", "archived", "checklist", "recurrence"];
const sortOptions = { newest: { createdAt: -1 }, oldest: { createdAt: 1 } };

function escapeRegex(value) { return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }
function isValidId(id) { return mongoose.isValidObjectId(id); }

function taskFilter(userId, query) {
  const filter = { user: new mongoose.Types.ObjectId(userId), archived: query.archived === "true" };
  if (query.status) filter.status = query.status;
  if (query.priority) filter.priority = query.priority;
  if (query.category) filter.category = query.category;
  if (query.tag) filter.tags = query.tag;
  if (query.pinned === "true") filter.pinned = true;
  if (query.overdue === "true") {
    filter.status = { $ne: "done" };
    filter.dueDate = { $lt: new Date(), $ne: null };
  }
  if (query.search) {
    const pattern = new RegExp(escapeRegex(query.search.trim()), "i");
    filter.$or = [{ title: pattern }, { description: pattern }, { category: pattern }, { tags: pattern }];
  }
  return filter;
}

async function listTasks(req, res, next) {
  try {
    const filter = taskFilter(req.user.id, req.query);
    let tasks;
    if (["priority", "dueDate", "pinned"].includes(req.query.sort)) {
      const first = req.query.sort === "priority" ? { priorityRank: -1 } : req.query.sort === "dueDate" ? { dueDateOrder: 1 } : { pinned: -1 };
      tasks = await Task.aggregate([
        { $match: filter },
        { $addFields: {
          priorityRank: { $switch: { branches: [{ case: { $eq: ["$priority", "high"] }, then: 3 }, { case: { $eq: ["$priority", "medium"] }, then: 2 }, { case: { $eq: ["$priority", "low"] }, then: 1 }], default: 0 } },
          dueDateOrder: { $ifNull: ["$dueDate", new Date("9999-12-31T23:59:59.999Z")]
        } } },
        { $sort: { ...first, createdAt: -1 } },
        { $project: { priorityRank: 0, dueDateOrder: 0 } }
      ]);
    } else {
      tasks = await Task.find(filter).sort(req.query.sort === "oldest" ? sortOptions.oldest : sortOptions.newest);
    }
    res.json({ tasks });
  } catch (error) { next(error); }
}

async function getTask(req, res, next) {
  try {
    if (!isValidId(req.params.id)) return res.status(400).json({ message: "Invalid task ID." });
    const task = await Task.findOne({ _id: req.params.id, user: req.user.id });
    if (!task) return res.status(404).json({ message: "Task not found." });
    res.json({ task });
  } catch (error) { next(error); }
}

async function createTask(req, res, next) {
  try {
    const fields = Object.fromEntries(editableFields.filter((field) => req.body[field] !== undefined).map((field) => [field, req.body[field]]));
    const task = await Task.create({ ...fields, user: req.user.id });
    res.status(201).json({ task });
  } catch (error) { next(error); }
}

async function updateTask(req, res, next) {
  try {
    if (!isValidId(req.params.id)) return res.status(400).json({ message: "Invalid task ID." });
    const fields = Object.fromEntries(editableFields.filter((field) => req.body[field] !== undefined).map((field) => [field, req.body[field]]));
    if (!Object.keys(fields).length) return res.status(400).json({ message: "Provide at least one task field to update." });
    const task = await Task.findOneAndUpdate({ _id: req.params.id, user: req.user.id }, { $set: fields }, { new: true, runValidators: true });
    if (!task) return res.status(404).json({ message: "Task not found." });
    res.json({ task });
  } catch (error) { next(error); }
}

async function deleteTask(req, res, next) {
  try {
    if (!isValidId(req.params.id)) return res.status(400).json({ message: "Invalid task ID." });
    const task = await Task.findOneAndDelete({ _id: req.params.id, user: req.user.id });
    if (!task) return res.status(404).json({ message: "Task not found." });
    res.json({ message: "Task deleted." });
  } catch (error) { next(error); }
}

async function bulkUpdate(req, res, next) {
  try {
    const ids = req.body.ids.filter(isValidId);
    if (!ids.length) return res.status(400).json({ message: "Provide at least one valid task ID." });
    const allowed = ["status", "priority", "category", "pinned", "archived"];
    const update = Object.fromEntries(allowed.filter((key) => req.body[key] !== undefined).map((key) => [key, req.body[key]]));
    if (!Object.keys(update).length) return res.status(400).json({ message: "Provide a bulk action." });
    const result = await Task.updateMany({ _id: { $in: ids }, user: req.user.id }, { $set: update });
    res.json({ modified: result.modifiedCount });
  } catch (error) { next(error); }
}

async function getStats(req, res, next) {
  try {
    const now = new Date();
    const base = { user: new mongoose.Types.ObjectId(req.user.id), archived: false };
    const [counts, overdue, completedToday, highPriority, categories] = await Promise.all([
      Task.aggregate([{ $match: base }, { $group: { _id: "$status", count: { $sum: 1 } } }]),
      Task.countDocuments({ ...base, status: { $ne: "done" }, dueDate: { $lt: now } }),
      Task.countDocuments({ ...base, status: "done", updatedAt: { $gte: new Date(now.setHours(0, 0, 0, 0)) } }),
      Task.countDocuments({ ...base, priority: "high", status: { $ne: "done" } }),
      Task.aggregate([{ $match: base }, { $group: { _id: "$category", count: { $sum: 1 } } }, { $sort: { count: -1 } }, { $limit: 6 }])
    ]);
    const stats = { total: 0, todo: 0, inProgress: 0, done: 0, overdue, completedToday, highPriority, categories };
    counts.forEach((item) => { stats.total += item.count; if (item._id === "todo") stats.todo = item.count; if (item._id === "in-progress") stats.inProgress = item.count; if (item._id === "done") stats.done = item.count; });
    res.json({ stats });
  } catch (error) { next(error); }
}

module.exports = { listTasks, getTask, createTask, updateTask, deleteTask, bulkUpdate, getStats };
