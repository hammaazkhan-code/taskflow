import { useState } from "react";

const blankTask = {
  title: "",
  description: "",
  status: "todo",
  priority: "medium",
  category: "",
  dueDate: "",
  tags: "",
  estimatedMinutes: "",
  pinned: false,
  archived: false,
  recurrence: "none",
  checklist: []
};

function getInitialValues(task) {
  if (!task) return blankTask;
  return {
    ...blankTask,
    title: task.title || "",
    description: task.description || "",
    status: task.status || "todo",
    priority: task.priority || "medium",
    category: task.category || "",
    dueDate: task.dueDate ? task.dueDate.slice(0, 10) : "",
    tags: (task.tags || []).join(", "),
    estimatedMinutes: task.estimatedMinutes || "",
    pinned: Boolean(task.pinned),
    archived: Boolean(task.archived),
    recurrence: task.recurrence || "none",
    checklist: task.checklist || []
  };
}

export default function TaskForm({ task, onSave, onCancel }) {
  const [values, setValues] = useState(() => getInitialValues(task));
  const [checkItem, setCheckItem] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  function update(event) {
    const { name, type, checked, value } = event.target;
    setValues((current) => ({ ...current, [name]: type === "checkbox" ? checked : value }));
  }
  function addCheckItem() {
    const text = checkItem.trim();
    if (!text) return;
    setValues((current) => ({ ...current, checklist: [...current.checklist, { text, done: false }] }));
    setCheckItem("");
  }
  function toggleCheck(index) {
    setValues((current) => ({ ...current, checklist: current.checklist.map((item, itemIndex) => itemIndex === index ? { ...item, done: !item.done } : item) }));
  }

  async function submit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      await onSave({
        ...values,
        category: values.category.trim() || "General",
        tags: values.tags.split(",").map((tag) => tag.trim()).filter(Boolean).slice(0, 8),
        estimatedMinutes: Number(values.estimatedMinutes) || 0,
        dueDate: values.dueDate ? new Date(`${values.dueDate}T00:00:00.000Z`).toISOString() : null
      });
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not save this task. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onCancel()}>
      <section className="task-modal panel" role="dialog" aria-modal="true" aria-labelledby="task-form-title">
        <div className="modal-heading">
          <div>
            <p className="eyebrow">{task ? "MAKE AN UPDATE" : "MAKE A PLAN"}</p>
            <h2 id="task-form-title">{task ? "Edit task" : "Add a task"}</h2>
          </div>
          <button className="icon-button" onClick={onCancel} aria-label="Close form">×</button>
        </div>
        {error && <p className="notice error-notice" role="alert">{error}</p>}
        <form className="form-stack" onSubmit={submit}>
          <label>
            Task title
            <input name="title" value={values.title} onChange={update} maxLength="120" autoFocus required />
          </label>
          <label>
            Description <span className="optional-label">Optional</span>
            <textarea name="description" rows="3" maxLength="2000" value={values.description} onChange={update} />
          </label>
          <div className="form-row">
            <label>
              Status
              <select name="status" value={values.status} onChange={update}>
                <option value="todo">To do</option>
                <option value="in-progress">In progress</option>
                <option value="done">Done</option>
              </select>
            </label>
            <label>
              Priority
              <select name="priority" value={values.priority} onChange={update}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </label>
          </div>
          <div className="form-row">
            <label>
              Category
              <input name="category" value={values.category} onChange={update} maxLength="50" placeholder="General" />
            </label>
            <label>
              Due date <span className="optional-label">Optional</span>
              <input name="dueDate" type="date" value={values.dueDate} onChange={update} />
            </label>
          </div>
          <div className="form-row">
            <label>
              Tags <span className="optional-label">Comma separated</span>
              <input name="tags" value={values.tags} onChange={update} placeholder="work, urgent" />
            </label>
            <label>
              Estimated minutes
              <input name="estimatedMinutes" type="number" min="0" max="10080" value={values.estimatedMinutes} onChange={update} />
            </label>
          </div>
          <div className="form-row">
            <label>
              Repeat
              <select name="recurrence" value={values.recurrence} onChange={update}>
                <option value="none">Does not repeat</option>
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
              </select>
            </label>
            <div className="toggle-row">
              <label>
                <input name="pinned" type="checkbox" checked={values.pinned} onChange={update} /> Pin task
              </label>
              <label>
                <input name="archived" type="checkbox" checked={values.archived} onChange={update} /> Archived
              </label>
            </div>
          </div>
          <div className="checklist-editor">
            <div className="checklist-add">
              <input value={checkItem} onChange={(event) => setCheckItem(event.target.value)} placeholder="Add a checklist item" />
              <button type="button" className="button button-quiet" onClick={addCheckItem}>Add</button>
            </div>
            {values.checklist.map((item, index) => (
              <label className="checklist-item" key={item._id || index}>
                <input type="checkbox" checked={item.done} onChange={() => toggleCheck(index)} />
                <span>{item.text}</span>
              </label>
            ))}
          </div>
          <div className="modal-actions">
            <button type="button" className="button button-quiet" onClick={onCancel} disabled={busy}>Cancel</button>
            <button className="button button-primary" disabled={busy}>{busy ? "Saving..." : task ? "Save changes" : "Create task"}</button>
          </div>
        </form>
      </section>
    </div>
  );
}
