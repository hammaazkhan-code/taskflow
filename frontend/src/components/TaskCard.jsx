const statusLabels = { todo: "To do", "in-progress": "In progress", done: "Done" };

export default function TaskCard({ task, onEdit, onDelete, onStatusChange, deleting, updating }) {
  const dueDate = task.dueDate
    ? new Date(task.dueDate).toLocaleDateString(undefined, {
      month: "short", day: "numeric", year: "numeric", timeZone: "UTC"
    })
    : null;

  return (
    <article className={`task-card panel ${task.status === "done" ? "task-complete" : ""}`}>
      <div className="task-topline">
        <span className={`priority-badge priority-${task.priority}`}>{task.priority} priority</span>
        <span className="category-label">{task.category || "General"}</span>
      </div>
      <h3>{task.title}</h3>
      {task.description && <p className="task-description">{task.description}</p>}
      <div className="task-meta">
        {dueDate && <span>Due {dueDate}</span>}
        <label className="status-control">
          <span className="sr-only">Change status for {task.title}</span>
          <select value={task.status} onChange={(event) => onStatusChange(task, event.target.value)} disabled={updating}>
            {Object.entries(statusLabels).map(([value, label]) => <option value={value} key={value}>{label}</option>)}
          </select>
        </label>
      </div>
      <div className="task-actions">
        <button className="button button-quiet button-small" onClick={() => onEdit(task)}>Edit</button>
        <button className="button button-danger button-small" onClick={() => onDelete(task)} disabled={deleting}>
          {deleting ? "Deleting..." : "Delete"}
        </button>
      </div>
    </article>
  );
}
