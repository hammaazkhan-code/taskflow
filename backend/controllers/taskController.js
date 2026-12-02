const mongoose = require("mongoose");
const Task = require("../models/Task");

const editableFields = ["title", "description", "status", "priority", "category", "dueDate"];
const sortOptions = {
  newest: { createdAt: -1 },
  oldest: { createdAt: 1 },
};

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function isValidId(id) {
  return mongoose.isValidObjectId(id);
}

function taskFilter(userId, query) {
  const filter = { user: new mongoose.Types.ObjectId(userId) };
  if (query.status) filter.status = query.status;
  if (query.priority) filter.priority = query.priority;
  if (query.search) {
    const pattern = new RegExp(escapeRegex(query.search.trim()), "i");
    filter.$or = [{ title: pattern }, { description: pattern }, { category: pattern }];
  }
  return filter;
}

async function listTasks(req, res, next) {
  try {
    const filter = taskFilter(req.user.id, req.query);
    let tasks;
    if (req.query.sort === "priority") {
      tasks = await Task.aggregate([
        { $match: filter },
        {
          $addFields: {
            priorityRank: {
              $switch: {
                branches: [
                  { case: { $eq: ["$priority", "high"] }, then: 3 },
                  { case: { $eq: ["$priority", "medium"] }, then: 2 },
                  { case: { $eq: ["$priority", "low"] }, then: 1 }
                ],
                default: 0
              }
            }
          }
        },
        { $sort: { priorityRank: -1, createdAt: -1 } },
        { $project: { priorityRank: 0 } }
      ]);
    } else if (req.query.sort === "dueDate") {
      tasks = await Task.aggregate([
        { $match: filter },
        { $addFields: { dueDateOrder: { $ifNull: ["$dueDate", new Date("9999-12-31T23:59:59.999Z")] } } },
        { $sort: { dueDateOrder: 1, createdAt: -1 } },
        { $project: { dueDateOrder: 0 } }
      ]);
    } else {
      tasks = await Task.find(filter).sort(sortOptions[req.query.sort] || sortOptions.newest);
    }
    return res.json({ tasks });
  } catch (error) {
    return next(error);
  }
}

async function getTask(req, res, next) {
  try {
    if (!isValidId(req.params.id)) return res.status(400).json({ message: "Invalid task ID." });
    const task = await Task.findOne({ _id: req.params.id, user: req.user.id });
    if (!task) return res.status(404).json({ message: "Task not found." });
    return res.json({ task });
  } catch (error) {
    return next(error);
  }
}

async function createTask(req, res, next) {
  try {
    const fields = Object.fromEntries(
      editableFields.filter((field) => req.body[field] !== undefined).map((field) => [field, req.body[field]])
    );
    const task = await Task.create({ ...fields, user: req.user.id });
    return res.status(201).json({ task });
  } catch (error) {
    return next(error);
  }
}

async function updateTask(req, res, next) {
  try {
    if (!isValidId(req.params.id)) return res.status(400).json({ message: "Invalid task ID." });
    const fields = Object.fromEntries(
      editableFields.filter((field) => req.body[field] !== undefined).map((field) => [field, req.body[field]])
    );
    if (Object.keys(fields).length === 0) {
      return res.status(400).json({ message: "Provide at least one task field to update." });
    }

    const task = await Task.findOneAndUpdate(
      { _id: req.params.id, user: req.user.id },
      { $set: fields },
      { new: true, runValidators: true }
    );
    if (!task) return res.status(404).json({ message: "Task not found." });
    return res.json({ task });
  } catch (error) {
    return next(error);
  }
}

async function deleteTask(req, res, next) {
  try {
    if (!isValidId(req.params.id)) return res.status(400).json({ message: "Invalid task ID." });
    const task = await Task.findOneAndDelete({ _id: req.params.id, user: req.user.id });
    if (!task) return res.status(404).json({ message: "Task not found." });
    return res.json({ message: "Task deleted." });
  } catch (error) {
    return next(error);
  }
}

async function getStats(req, res, next) {
  try {
    const counts = await Task.aggregate([
      { $match: { user: new mongoose.Types.ObjectId(req.user.id) } },
      { $group: { _id: "$status", count: { $sum: 1 } } }
    ]);
    const stats = { total: 0, todo: 0, inProgress: 0, done: 0 };
    for (const item of counts) {
      stats.total += item.count;
      if (item._id === "todo") stats.todo = item.count;
      if (item._id === "in-progress") stats.inProgress = item.count;
      if (item._id === "done") stats.done = item.count;
    }
    return res.json({ stats });
  } catch (error) {
    return next(error);
  }
}

module.exports = { listTasks, getTask, createTask, updateTask, deleteTask, getStats };
