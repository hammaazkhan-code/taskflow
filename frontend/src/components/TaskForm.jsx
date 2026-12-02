import { useState } from "react";

const blankTask = {
  title: "",
  description: "",
  status: "todo",
  priority: "medium",
  category: "",
  dueDate: ""
};

function getInitialValues(task) {
  if (!task) return blankTask;
  return {
    title: task.title || "",
    description: task.description || "",
    status: task.status || "todo",
    priority: task.priority || "medium",
    category: task.category || "",
    dueDate: task.dueDate ? task.dueDate.slice(0, 10) : ""
  };
}

export default function TaskForm({ task, onSave, onCancel }) {
  const [values, setValues] = useState(() => getInitialValues(task));
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  function update(event) {
    setValues((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function submit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      await onSave({
        ...values,
        category: values.category.trim() || "General",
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
          <button className="icon-button" onClick={onCancel} aria-label="Close form">x</button>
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
          <div className="modal-actions">
            <button type="button" className="button button-quiet" onClick={onCancel} disabled={busy}>Cancel</button>
            <button className="button button-primary" disabled={busy}>{busy ? "Saving..." : task ? "Save changes" : "Create task"}</button>
          </div>
        </form>
      </section>
    </div>
  );
}
