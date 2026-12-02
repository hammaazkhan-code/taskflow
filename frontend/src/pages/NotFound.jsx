import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <main className="not-found">
      <p className="eyebrow">404 · PAGE NOT FOUND</p>
      <h1>This page wandered off.</h1>
      <p>The address may be outdated, but your tasks are right where you left them.</p>
      <Link className="button button-primary" to="/dashboard">Back to TaskFlow</Link>
    </main>
  );
}
