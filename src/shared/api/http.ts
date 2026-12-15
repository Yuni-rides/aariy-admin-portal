import axios, { AxiosError, AxiosInstance, InternalAxiosRequestConfig } from "axios";
import Cookies from "js-cookie";
import { env } from "@/core/env/env";
import { useAuthStore } from "@/features/auth/auth.store";

type RefreshTokenResponse = {
  status: boolean;
  code: string;
  message: string;
  data: {
    accessToken: string;
    refreshToken: string;
    sessionExpiresAt: string;
  };
};

export const http = axios.create({
  baseURL: env.NEXT_PUBLIC_API_BASE_URL,
  withCredentials: true,
  timeout: 15000,
});

export const httpUpload = axios.create({
  baseURL: env.NEXT_PUBLIC_API_BASE_URL,
  withCredentials: true,
  timeout: 0,
});

// ─────────────────────────────────────────────────────────────
// 1. Every request: attach the access token
// ─────────────────────────────────────────────────────────────
const addTokenInterceptor = (config: InternalAxiosRequestConfig) => {
  if (typeof window !== "undefined") {
    const token = useAuthStore.getState().accessToken;
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
};

// ─────────────────────────────────────────────────────────────
// 2. Session is over: clear everything and go to /login
// ─────────────────────────────────────────────────────────────
const forceLogout = () => {
  if (typeof window === "undefined") return;
  useAuthStore.setState({ user: null, accessToken: null, refreshToken: null });
  Cookies.remove("token"); // so the middleware stops letting the user in
  localStorage.removeItem("auth-storage");
  if (window.location.pathname !== "/login") window.location.href = "/login";
};

// ─────────────────────────────────────────────────────────────
// 3. On 401: refresh once, retry, and hold other requests meanwhile
// ─────────────────────────────────────────────────────────────
let isRefreshing = false;
let failedQueue: Array<{
  resolve: (token: string) => void;
  reject: (error: unknown) => void;
}> = [];

const processQueue = (error: unknown, token: string | null = null) => {
  failedQueue.forEach((p) => (error ? p.reject(error) : token && p.resolve(token)));
  failedQueue = [];
};

/** Should this refresh failure end the session? */
const refreshWasRefused = (err: unknown) => {
  // Our own throw below (server answered with status: false)
  if (!(err as AxiosError)?.isAxiosError) return true;
  const status = (err as AxiosError).response?.status;
  // 4xx = the server rejected this refresh token (expired, reused, malformed).
  // No status (network down) or 5xx (server trouble) = try again later, stay signed in.
  return status !== undefined && status >= 400 && status < 500;
};

const attachRefreshInterceptor = (instance: AxiosInstance) => {
  instance.interceptors.response.use(
    (response) => response,
    async (error: AxiosError) => {
      const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };

      const isAuthCall =
        originalRequest?.url?.includes("auth/refresh") || originalRequest?.url?.includes("auth/login");

      if (error.response?.status !== 401 || !originalRequest || originalRequest._retry || isAuthCall) {
        return Promise.reject(error);
      }

      // Another request is already refreshing: wait for its new token.
      if (isRefreshing) {
        return new Promise<string>((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        }).then((newToken) => {
          originalRequest.headers.Authorization = `Bearer ${newToken}`;
          return instance(originalRequest);
        });
      }

      // Nothing to refresh with: the session is already gone.
      const currentRefreshToken = useAuthStore.getState().refreshToken;
      if (!currentRefreshToken) {
        forceLogout();
        return Promise.reject(error);
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const res = await axios.post<RefreshTokenResponse>(
          `${env.NEXT_PUBLIC_API_BASE_URL}/admin/auth/refresh`,
          { refreshToken: currentRefreshToken },
          { withCredentials: true },
        );

        if (!res.data?.status || !res.data?.data?.accessToken) {
          throw new Error(res.data?.message || "Failed to refresh token");
        }

        const { accessToken, refreshToken } = res.data.data;
        useAuthStore.getState().setTokens(accessToken, refreshToken);

        processQueue(null, accessToken);

        originalRequest.headers.Authorization = `Bearer ${accessToken}`;
        return instance(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError, null);
        if (refreshWasRefused(refreshError)) forceLogout();
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    },
  );
};

http.interceptors.request.use(addTokenInterceptor);
httpUpload.interceptors.request.use(addTokenInterceptor);

attachRefreshInterceptor(http);
attachRefreshInterceptor(httpUpload);