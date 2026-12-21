import axios from "axios";

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1";

const dashApi = axios.create({
  baseURL: BASE_URL,
  withCredentials: true,
  headers: { "Content-Type": "application/json" },
});

let accessToken = null;
let refreshing = null;

export const setAccessToken = (token) => { accessToken = token; };
export const clearAccessToken = () => { accessToken = null; };

dashApi.interceptors.request.use((config) => {
  if (accessToken) config.headers.Authorization = `Bearer ${accessToken}`;
  if (process.env.NODE_ENV === "development") {
    // Never log request bodies: they contain passwords and one-time codes.
    console.log(`[API] ${config.method?.toUpperCase()} ${config.url}`);
  }
  return config;
});

dashApi.interceptors.response.use(
  (res) => {
    if (process.env.NODE_ENV === "development") {
      console.log(`[API] ← ${res.status} ${res.config.url}`);
    }
    return res;
  },
  async (err) => {
    if (process.env.NODE_ENV === "development") {
      console.error(`[API] ← ${err.response?.status} ${err.config?.url}`, err.response?.data?.message);
    }
    const original = err.config;
    const isAuthCall = /\/auth\/(login|mfa|refresh|forgot-password|reset-password|logout)/.test(original?.url || "");
    if (err.response?.status === 401 && original && !original._retry && !isAuthCall) {
      original._retry = true;
      try {
        // Single-flight: the refresh token rotates on use, so parallel 401s
        // (e.g. several widgets loading at once) must share one refresh call.
        refreshing ||= axios
          .post(`${BASE_URL}/auth/refresh`, {}, { withCredentials: true })
          .then(({ data }) => data.data.accessToken)
          .finally(() => { setTimeout(() => { refreshing = null; }, 0); });
        const token = await refreshing;
        setAccessToken(token);
        original.headers.Authorization = `Bearer ${token}`;
        return dashApi(original);
      } catch {
        clearAccessToken();
        if (typeof window !== "undefined" && !window.location.pathname.startsWith("/staff-portal")) {
          window.location.href = "/staff-portal/login";
        }
      }
    }
    return Promise.reject(err);
  }
);

export default dashApi;
