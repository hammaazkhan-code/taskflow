const mongoose = require("mongoose");

const checklistSchema = new mongoose.Schema(
  {
    text: { type: String, required: true, trim: true, maxlength: 180 },
    done: { type: Boolean, default: false }
  },
  { _id: true }
);

const taskSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, trim: true, maxlength: 2000, default: "" },
    status: { type: String, enum: ["todo", "in-progress", "done"], default: "todo" },
    priority: { type: String, enum: ["low", "medium", "high"], default: "medium" },
    category: { type: String, trim: true, maxlength: 50, default: "General" },
    dueDate: { type: Date, default: null },
    tags: [{ type: String, trim: true, maxlength: 30 }],
    estimatedMinutes: { type: Number, min: 0, max: 10080, default: 0 },
    pinned: { type: Boolean, default: false },
    archived: { type: Boolean, default: false },
    checklist: { type: [checklistSchema], default: [] },
    recurrence: { type: String, enum: ["none", "daily", "weekly", "monthly"], default: "none" }
  },
  { timestamps: true }
);

taskSchema.index({ user: 1, pinned: -1, updatedAt: -1 });

taskSchema.virtual("completionPercent").get(function () {
  if (!this.checklist?.length) return this.status === "done" ? 100 : 0;
  return Math.round((this.checklist.filter((item) => item.done).length / this.checklist.length) * 100);
});

taskSchema.set("toJSON", { virtuals: true });

taskSchema.pre("save", function normalizeTags(next) {
  if (Array.isArray(this.tags)) {
    this.tags = [...new Set(this.tags.map((tag) => tag.trim()).filter(Boolean))].slice(0, 8);
  }
  next();
});

module.exports = mongoose.model("Task", taskSchema);
