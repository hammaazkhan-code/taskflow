import axios from "axios";

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("taskflow_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  window.dispatchEvent(new Event("taskflow:request-start"));
  return config;
});

api.interceptors.response.use(
  (response) => {
    window.dispatchEvent(new Event("taskflow:request-end"));
    return response;
  },
  (error) => {
    window.dispatchEvent(new Event("taskflow:request-end"));
    if (error.response?.status === 401) {
      localStorage.removeItem("taskflow_token");
      localStorage.removeItem("taskflow_user");
      window.dispatchEvent(new Event("taskflow:unauthorized"));
    }
    return Promise.reject(error);
  }
);

export default api;
