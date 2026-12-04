const statusLabels = { todo: "To do", "in-progress": "In progress", done: "Done" };

export default function TaskCard({ task, onEdit, onDelete, onStatusChange, onPin, selected, onSelect, deleting, updating }) {
  const dueDate = task.dueDate
    ? new Date(task.dueDate).toLocaleDateString(undefined, {
      month: "short", day: "numeric", year: "numeric", timeZone: "UTC"
    })
    : null;
  const overdue = task.dueDate && task.status !== "done" && new Date(task.dueDate) < new Date();
  const checklist = task.checklist || [];
  const completedItems = checklist.filter((item) => item.done).length;
  const progress = checklist.length ? Math.round((completedItems / checklist.length) * 100) : task.status === "done" ? 100 : 0;

  return (
    <article className={`task-card panel ${task.status === "done" ? "task-complete" : ""} ${selected ? "task-selected" : ""}`}>
      <div className="task-topline">
        <div className="task-selection">
          <input type="checkbox" checked={selected} onChange={() => onSelect(task._id)} aria-label={`Select ${task.title}`} />
          <span className={`priority-badge priority-${task.priority}`}>{task.priority} priority</span>
        </div>
        <button className={`pin-button ${task.pinned ? "pinned" : ""}`} onClick={() => onPin(task)} title={task.pinned ? "Unpin task" : "Pin task"} aria-label={task.pinned ? "Unpin task" : "Pin task"}>◆</button>
      </div>
      <div className="task-category-row">
        <span className="category-label">{task.category || "General"}</span>
        {task.recurrence && task.recurrence !== "none" && <span className="recurrence-label">↻ {task.recurrence}</span>}
      </div>
      <h3>{task.title}</h3>
      {task.description && <p className="task-description">{task.description}</p>}
      {task.tags?.length > 0 && <div className="tag-row">{task.tags.slice(0, 4).map((tag) => <span className="tag-chip" key={tag}>#{tag}</span>)}</div>}
      {(checklist.length > 0 || progress > 0) && <div className="progress-row"><div className="progress-track"><span style={{ width: `${progress}%` }} /></div><small>{progress}%</small></div>}
      <div className="task-meta">
        <div className="task-dates">
          {dueDate && <span className={overdue ? "overdue" : ""}>{overdue ? "Overdue · " : "Due "}{dueDate}</span>}
          {task.estimatedMinutes > 0 && <span>{task.estimatedMinutes} min</span>}
        </div>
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
