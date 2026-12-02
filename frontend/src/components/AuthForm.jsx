import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function AuthForm({ mode }) {
  const isRegister = mode === "register";
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [values, setValues] = useState({ name: "", email: "", password: "" });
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
      await (isRegister ? register(values) : login({ email: values.email, password: values.password }));
      navigate("/dashboard", { replace: true });
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not connect to TaskFlow. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
        <a className="brand auth-brand" href="/"><span className="brand-icon">TF</span><span>taskflow</span></a>
        <p className="eyebrow">{isRegister ? "A LITTLE MORE FOCUS, EVERY DAY" : "WELCOME BACK"}</p>
        <h1>{isRegister ? "Create your account" : "Sign in to TaskFlow"}</h1>
        <p className="auth-copy">{isRegister ? "Make a plan, then make it happen." : "Your next step is waiting for you."}</p>
        {error && <p className="notice error-notice" role="alert">{error}</p>}
        <form className="form-stack" onSubmit={submit}>
          {isRegister && (
            <label>
              Name
              <input name="name" value={values.name} onChange={update} autoComplete="name" minLength="2" maxLength="80" required />
            </label>
          )}
          <label>
            Email address
            <input name="email" type="email" value={values.email} onChange={update} autoComplete="email" required />
          </label>
          <label>
            Password
            <input
              name="password"
              type="password"
              value={values.password}
              onChange={update}
              autoComplete={isRegister ? "new-password" : "current-password"}
              minLength="6"
              required
            />
            {isRegister && <span className="field-hint">Use at least 6 characters.</span>}
          </label>
          <button className="button button-primary button-full" disabled={busy}>
            {busy ? "Please wait..." : isRegister ? "Create account" : "Sign in"}
          </button>
        </form>
        <p className="auth-switch">
          {isRegister ? "Already have an account?" : "New to TaskFlow?"}{" "}
          <Link to={isRegister ? "/login" : "/register"}>{isRegister ? "Sign in" : "Create an account"}</Link>
        </p>
      </section>
    </main>
  );
}
