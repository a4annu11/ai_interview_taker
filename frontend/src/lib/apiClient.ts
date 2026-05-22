import { store } from "@/redux/store";
import { logout } from "@/redux/slices/authSlice";

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

async function fetchClient(endpoint: string, options: RequestInit = {}) {
  // Get token from Redux store first, fallback to localStorage
  let token = store.getState().auth.token;
  if (!token && typeof window !== "undefined") {
    token = localStorage.getItem("token");
  }

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const config: RequestInit = {
    ...options,
    headers,
  };

  try {
    const response = await fetch(`${BASE_URL}${endpoint}`, config);

    if (response.status === 401) {
      // Auto logout if 401 Unauthorized
      store.dispatch(logout());
      if (typeof window !== "undefined") {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        window.location.href = "/login";
      }
    }

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw { status: response.status, ...data };
    }

    return data;
  } catch (error) {
    console.error("API Error:", error);
    throw error;
  }
}

export const api = {
  get: (endpoint: string, options?: RequestInit) => fetchClient(endpoint, { ...options, method: "GET" }),
  post: (endpoint: string, body: any, options?: RequestInit) => fetchClient(endpoint, { ...options, method: "POST", body: JSON.stringify(body) }),
  put: (endpoint: string, body: any, options?: RequestInit) => fetchClient(endpoint, { ...options, method: "PUT", body: JSON.stringify(body) }),
  delete: (endpoint: string, options?: RequestInit) => fetchClient(endpoint, { ...options, method: "DELETE" }),
};
