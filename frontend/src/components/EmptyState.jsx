export default function EmptyState({ filtered, onAdd }) {
  return (
    <section className="empty-state panel">
      <div className="empty-mark" aria-hidden="true">✓</div>
      <h2>{filtered ? "No tasks match those filters" : "A clear space to start"}</h2>
      <p>{filtered ? "Try changing your search or filters." : "Add one small task and build momentum."}</p>
      {!filtered && <button className="button button-primary" onClick={onAdd}>Create your first task</button>}
    </section>
  );
}
