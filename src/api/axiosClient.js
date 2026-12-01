import axios from "axios";

const axiosClient = axios.create({
  baseURL: process.env.REACT_APP_API_URL || "http://127.0.0.1:5000/api",
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

const PUBLIC_AUTH_PATHS = [
  "/auth/login",
  "/auth/register",
  "/auth/forgot-password",
  "/auth/reset-password",
];

axiosClient.interceptors.request.use((config) => {
  const url = config.url || "";
  const isPublicAuth = PUBLIC_AUTH_PATHS.some((path) => url.includes(path));

  if (!isPublicAuth) {
    const token = localStorage.getItem("smashgear_token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

axiosClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const message = error.response?.data?.message || "";
    const currentPath = window.location.pathname;
    const onAuthPage = ["/login", "/register", "/forgot-password"].some((p) =>
      currentPath.includes(p)
    );

    if (
      status === 401 ||
      (status === 403 && message.toLowerCase().includes("blocked"))
    ) {
      localStorage.removeItem("smashgear_token");
      localStorage.removeItem("smashgear_user");
      if (!onAuthPage) {
        window.location.href = "/login";
      }
    }

    return Promise.reject(error);
  }
);

export default axiosClient;