// services/api.ts
import type { AxiosError, AxiosRequestConfig } from "axios";
import axios from "axios";
import * as SecureStore from "expo-secure-store";

export const baseUrl = "https://csfood.vercel.app/api/v1";

export const api = axios.create({
  baseURL: baseUrl,
  timeout: 15000,
  headers: { "Content-Type": "application/json" },
});

export const tokenStore = {
  getAccess: () => SecureStore.getItemAsync("accessToken"),
  getRefresh: () => SecureStore.getItemAsync("refreshToken"),

  set: async (access: string, refresh: string) => {
    await SecureStore.setItemAsync("accessToken", access);
    await SecureStore.setItemAsync("refreshToken", refresh);
  },

  setAccess: (access: string) =>
    SecureStore.setItemAsync("accessToken", access),

  clear: async () => {
    await SecureStore.deleteItemAsync("accessToken");
    await SecureStore.deleteItemAsync("refreshToken");
  },
};

/* -------------------------------------------------------------------------- */
/*                            Request interceptor                             */
/* -------------------------------------------------------------------------- */

api.interceptors.request.use(async (config) => {
  const token = await tokenStore.getAccess();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

/* -------------------------------------------------------------------------- */
/*                            Response interceptor                            */
/* -------------------------------------------------------------------------- */

let isRefreshing = false;

let pending: Array<{
  resolve: (token: string) => void;
  reject: (err: unknown) => void;
}> = [];

const flush = (err: unknown, token?: string) => {
  pending.forEach((p) => (err ? p.reject(err) : p.resolve(token!)));
  pending = [];
};

/** Registered by the auth slice so the interceptor can sign the user out. */
let onRefreshFailed: (() => void) | null = null;

export const registerRefreshFailureHandler = (fn: () => void) => {
  onRefreshFailed = fn;
};

api.interceptors.response.use(
  (res) => res,
  async (error: AxiosError) => {
    const original = error.config as AxiosRequestConfig & { _retry?: boolean };
    const status = error.response?.status;

    // Only attempt refresh for 401s, once per request, and never for the
    // refresh endpoint itself (that would loop forever).
    const isRefreshCall = original?.url?.includes("/auth/refresh");

    if (status !== 401 || original._retry || isRefreshCall) {
      return Promise.reject(error);
    }

    // A refresh is already in flight — queue this request behind it.
    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        pending.push({
          resolve: (token) => {
            original.headers = {
              ...original.headers,
              Authorization: `Bearer ${token}`,
            };
            resolve(api(original));
          },
          reject,
        });
      });
    }

    original._retry = true;
    isRefreshing = true;

    try {
      const refreshToken = await tokenStore.getRefresh();
      if (!refreshToken) throw new Error("No refresh token");

      // Raw axios here on purpose — using `api` would re-trigger this
      // interceptor and cause an infinite loop.
      const { data } = await axios.post(`${baseUrl}/auth/refresh`, {
        refreshToken,
      });

      // If you later add refresh-token rotation on the server, also store
      // data.refreshToken via tokenStore.set(...).
      await tokenStore.setAccess(data.accessToken);
      flush(null, data.accessToken);

      original.headers = {
        ...original.headers,
        Authorization: `Bearer ${data.accessToken}`,
      };
      return api(original);
    } catch (refreshErr) {
      flush(refreshErr);
      await tokenStore.clear();
      onRefreshFailed?.();
      return Promise.reject(refreshErr);
    } finally {
      isRefreshing = false;
    }
  },
);

export default api;
