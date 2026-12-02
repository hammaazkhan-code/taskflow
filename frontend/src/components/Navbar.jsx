import { useAuth } from "../context/AuthContext";

export default function Navbar() {
  const { user, logout } = useAuth();

  return (
    <header className="topbar">
      <a className="brand" href="/dashboard" aria-label="TaskFlow home">
        <span className="brand-icon">TF</span>
        <span>taskflow</span>
      </a>
      <div className="user-menu">
        <span className="user-greeting">Hello, {user?.name?.split(" ")[0]}</span>
        <button className="button button-quiet button-small" onClick={logout}>Sign out</button>
      </div>
    </header>
  );
}
