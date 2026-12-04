import { useCallback, useEffect, useState } from "react";
import api from "../api/axios";
import EmptyState from "../components/EmptyState";
import Loader from "../components/Loader";
import Navbar from "../components/Navbar";
import TaskCard from "../components/TaskCard";
import TaskForm from "../components/TaskForm";

const emptyStats = { total: 0, todo: 0, inProgress: 0, done: 0, overdue: 0, completedToday: 0, highPriority: 0, categories: [] };
function messageFrom(error, fallback) { return error.response?.data?.message || fallback; }

export default function Dashboard() {
  const [tasks, setTasks] = useState([]);
  const [stats, setStats] = useState(emptyStats);
  const [filters, setFilters] = useState({ search: "", status: "", priority: "", category: "", sort: "pinned", overdue: "", archived: "" });
  const [taskLoading, setTaskLoading] = useState(true);
  const [statsLoading, setStatsLoading] = useState(true);
  const [statusUpdatingId, setStatusUpdatingId] = useState("");
  const [error, setError] = useState("");
  const [statsError, setStatsError] = useState("");
  const [modalTask, setModalTask] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [deletingId, setDeletingId] = useState("");
  const [selected, setSelected] = useState([]);
  const [dark, setDark] = useState(() => localStorage.getItem("taskflow-theme") === "dark");

  useEffect(() => { document.documentElement.dataset.theme = dark ? "dark" : "light"; localStorage.setItem("taskflow-theme", dark ? "dark" : "light"); }, [dark]);

  const loadTasks = useCallback(async () => {
    setTaskLoading(true); setError("");
    try {
      const params = Object.fromEntries(Object.entries(filters).filter(([, value]) => value));
      const { data } = await api.get("/tasks", { params }); setTasks(data.tasks); setSelected([]);
    } catch (requestError) { setError(messageFrom(requestError, "Could not load your tasks. Please try again.")); }
    finally { setTaskLoading(false); }
  }, [filters]);

  const loadStats = useCallback(async () => {
    setStatsLoading(true); setStatsError("");
    try { const { data } = await api.get("/tasks/stats"); setStats(data.stats); }
    catch (requestError) { setStatsError(messageFrom(requestError, "Could not load task totals.")); }
    finally { setStatsLoading(false); }
  }, []);

  useEffect(() => { loadTasks(); }, [loadTasks]);
  useEffect(() => { loadStats(); }, [loadStats]);
  function changeFilter(event) { setFilters((current) => ({ ...current, [event.target.name]: event.target.value })); }

  async function saveTask(values) { if (modalTask) await api.put(`/tasks/${modalTask._id}`, values); else await api.post("/tasks", values); setShowForm(false); setModalTask(null); await Promise.all([loadTasks(), loadStats()]); }
  async function changeStatus(task, status) { setError(""); setStatusUpdatingId(task._id); try { const { data } = await api.put(`/tasks/${task._id}`, { status }); setTasks((current) => current.map((item) => item._id === task._id ? data.task : item)); await loadStats(); } catch (requestError) { setError(messageFrom(requestError, "Could not update task status.")); } finally { setStatusUpdatingId(""); } }
  async function togglePin(task) { try { const { data } = await api.put(`/tasks/${task._id}`, { pinned: !task.pinned }); setTasks((current) => current.map((item) => item._id === task._id ? data.task : item)); } catch (requestError) { setError(messageFrom(requestError, "Could not update pin.")); } }
  async function deleteTask(task) { if (!window.confirm(`Delete "${task.title}"? This cannot be undone.`)) return; setDeletingId(task._id); setError(""); try { await api.delete(`/tasks/${task._id}`); setTasks((current) => current.filter((item) => item._id !== task._id)); await loadStats(); } catch (requestError) { setError(messageFrom(requestError, "Could not delete this task.")); } finally { setDeletingId(""); } }

  function toggleSelected(id) { setSelected((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]); }
  async function bulkAction(action) {
    if (!selected.length) return;
    try {
      const update = action === "done" ? { status: "done" } : action === "todo" ? { status: "todo" } : action === "archive" ? { archived: true } : { pinned: true };
      await api.post("/tasks/bulk", { ids: selected, ...update }); await Promise.all([loadTasks(), loadStats()]);
    } catch (requestError) { setError(messageFrom(requestError, "Could not apply the bulk action.")); }
  }
  function exportTasks() {
    const header = ["Title", "Description", "Status", "Priority", "Category", "Due date", "Tags"];
    const rows = tasks.map((task) => [task.title, task.description, task.status, task.priority, task.category, task.dueDate ? task.dueDate.slice(0, 10) : "", (task.tags || []).join(" | ")]);
    const csv = [header, ...rows].map((row) => row.map((value) => `"${String(value || "").replace(/"/g, '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" })); const link = document.createElement("a"); link.href = url; link.download = "taskflow-export.csv"; link.click(); URL.revokeObjectURL(url);
  }

  const hasFilters = Boolean(filters.search || filters.status || filters.priority || filters.category || filters.overdue || filters.archived === "true");
  const totals = [["Total tasks", stats.total, "stat-total"], ["To do", stats.todo, "stat-todo"], ["In progress", stats.inProgress, "stat-progress"], ["Completed", stats.done, "stat-done"]];

  return (
    <div className="app-shell"><Navbar /><main className="page-content">
      <section className="welcome-row"><div><p className="eyebrow">YOUR PERSONAL WORKSPACE</p><h1>Make today count<span className="heading-dot">.</span></h1><p className="muted">A little progress adds up. What will you move forward today?</p></div><div className="welcome-actions"><button className="icon-button theme-button" onClick={() => setDark((value) => !value)} title="Toggle theme" aria-label="Toggle theme">{dark ? "☀" : "☾"}</button><button className="button button-primary add-task-button" onClick={() => { setModalTask(null); setShowForm(true); }}><span aria-hidden="true">+</span> Add task</button></div></section>
      {statsError && <p className="notice error-notice" role="alert">{statsError}</p>}
      <section className="stats-grid" aria-label="Task summary">{totals.map(([label, count, className]) => <article className={`stat-card panel ${className}`} key={label}><span className="stat-label">{label}</span><strong>{statsLoading ? "—" : count}</strong></article>)}</section>
      <section className="insights-grid"><button className="insight-card" onClick={() => setFilters((current) => ({ ...current, overdue: "true", archived: "" }))}><span>Overdue</span><strong>{stats.overdue}</strong></button><button className="insight-card" onClick={() => setFilters((current) => ({ ...current, status: "done", overdue: "", archived: "" }))}><span>Done today</span><strong>{stats.completedToday}</strong></button><button className="insight-card" onClick={() => setFilters((current) => ({ ...current, priority: "high", overdue: "", archived: "" }))}><span>High priority</span><strong>{stats.highPriority}</strong></button></section>
      <section className="tasks-section">
        <div className="section-heading"><div><p className="eyebrow">YOUR PLAN</p><h2>Tasks <span className="task-count">{taskLoading ? "" : tasks.length}</span></h2></div><div className="heading-actions"><button className="button button-quiet" onClick={exportTasks}>Export CSV</button><button className="button button-primary mobile-add" onClick={() => { setModalTask(null); setShowForm(true); }}>+ Add task</button></div></div>
        <div className="filter-bar panel"><label className="search-field"><span aria-hidden="true">⌕</span><span className="sr-only">Search tasks</span><input name="search" value={filters.search} onChange={changeFilter} placeholder="Search tasks..." /></label><label><span className="sr-only">Filter by status</span><select name="status" value={filters.status} onChange={changeFilter}><option value="">All statuses</option><option value="todo">To do</option><option value="in-progress">In progress</option><option value="done">Done</option></select></label><label><span className="sr-only">Filter by priority</span><select name="priority" value={filters.priority} onChange={changeFilter}><option value="">All priorities</option><option value="high">High priority</option><option value="medium">Medium priority</option><option value="low">Low priority</option></select></label><label><span className="sr-only">Filter by category</span><select name="category" value={filters.category} onChange={changeFilter}><option value="">All categories</option>{stats.categories.map((item) => <option value={item._id} key={item._id}>{item._id}</option>)}</select></label><label><span className="sr-only">Sort tasks</span><select name="sort" value={filters.sort} onChange={changeFilter}><option value="pinned">Pinned first</option><option value="newest">Recently added</option><option value="oldest">Oldest first</option><option value="dueDate">Due date</option><option value="priority">Priority</option></select></label><button className={`archive-toggle ${filters.archived === "true" ? "active" : ""}`} onClick={() => setFilters((current) => ({ ...current, archived: current.archived === "true" ? "" : "true", overdue: "" }))}>{filters.archived === "true" ? "Back to active" : "Archive"}</button></div>
        {selected.length > 0 && <div className="bulk-bar panel"><strong>{selected.length} selected</strong><button onClick={() => bulkAction("done")}>Mark done</button><button onClick={() => bulkAction("todo")}>Move to to-do</button><button onClick={() => bulkAction("pin")}>Pin</button><button onClick={() => bulkAction("archive")}>Archive</button><button onClick={() => setSelected([])}>Clear</button></div>}
        {error && <p className="notice error-notice" role="alert">{error}</p>}
        {taskLoading ? <Loader label="Loading your tasks..." /> : tasks.length === 0 ? <EmptyState filtered={hasFilters} onAdd={() => { setModalTask(null); setShowForm(true); }} /> : <div className="task-grid">{tasks.map((task) => <TaskCard key={task._id} task={task} onEdit={(selectedTask) => { setModalTask(selectedTask); setShowForm(true); }} onDelete={deleteTask} onStatusChange={changeStatus} onPin={togglePin} selected={selected.includes(task._id)} onSelect={toggleSelected} deleting={deletingId === task._id} updating={statusUpdatingId === task._id} />)}</div>}
      </section>
    </main>{showForm && <TaskForm task={modalTask} onSave={saveTask} onCancel={() => { setShowForm(false); setModalTask(null); }} />}</div>
  );
}
