import axios from "axios";

export const API_BASE_URL = (import.meta.env.VITE_API_URL || "http://localhost:5050").replace(/\/$/, "");

let tokenGetter = null;
let clerkSignOutFn = null;

export function setAuthTokenGetter(fn) {
  tokenGetter = fn;
}

export function setClerkSignOut(fn) {
  clerkSignOutFn = fn;
}

export async function getAuthToken() {
  if (!tokenGetter) return null;
  try {
    return await tokenGetter();
  } catch {
    return null;
  }
}

export async function performClerkSignOut() {
  if (clerkSignOutFn) {
    await clerkSignOutFn();
  }
}

const axiosClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

axiosClient.interceptors.request.use(async (config) => {
  const token = await getAuthToken();
  if (token) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default axiosClient;
