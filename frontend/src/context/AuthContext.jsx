import { createContext, useContext, useEffect, useState } from "react";
import api from "../api/axios";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem("taskflow_token"));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    function clearSession() {
      localStorage.removeItem("taskflow_token");
      localStorage.removeItem("taskflow_user");
      setToken(null);
      setUser(null);
      setLoading(false);
    }

    window.addEventListener("taskflow:unauthorized", clearSession);
    if (!token) {
      setLoading(false);
      return () => window.removeEventListener("taskflow:unauthorized", clearSession);
    }

    api.get("/auth/me")
      .then(({ data }) => {
        setUser(data.user);
        localStorage.setItem("taskflow_user", JSON.stringify(data.user));
      })
      .catch(() => clearSession())
      .finally(() => setLoading(false));

    return () => window.removeEventListener("taskflow:unauthorized", clearSession);
  }, [token]);

  async function authenticate(path, values) {
    const { data } = await api.post(`/auth/${path}`, values);
    localStorage.setItem("taskflow_token", data.token);
    localStorage.setItem("taskflow_user", JSON.stringify(data.user));
    setToken(data.token);
    setUser(data.user);
    return data.user;
  }

  function logout() {
    localStorage.removeItem("taskflow_token");
    localStorage.removeItem("taskflow_user");
    setToken(null);
    setUser(null);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        login: (values) => authenticate("login", values),
        register: (values) => authenticate("register", values),
        logout
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider.");
  return context;
}
