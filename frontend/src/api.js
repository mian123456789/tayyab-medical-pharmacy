import axios from "axios";

const api = axios.create({ baseURL: "/api" });

// Authentication lasts only until this page is closed or reloaded.
let authToken = null;
export const setAuthToken = (token) => { authToken = token || null; };

// Remove credentials saved by older versions of the app.
try { localStorage.removeItem("user"); } catch { /* Storage may be disabled. */ }

api.interceptors.request.use((config) => {
  if (authToken) config.headers.Authorization = `Bearer ${authToken}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (requestError) => {
    const isAuthenticationRequest =
      requestError.config?.url?.startsWith("/auth/");
    if (requestError.response?.status === 401 && !isAuthenticationRequest) {
      setAuthToken(null);
      window.location.href = "/login";
    }
    return Promise.reject(requestError);
  }
);

export const getError = (requestError) =>
  requestError.response?.data?.message ||
  requestError.message ||
  "Something went wrong";

export default api;
