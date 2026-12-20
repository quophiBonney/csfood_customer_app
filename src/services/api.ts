// services/api.ts
import type { AxiosError, InternalAxiosRequestConfig } from "axios";
import axios from "axios";
import * as SecureStore from "expo-secure-store";

export const baseUrl = "http://192.168.100.5:5000/api/v1";
// export const baseUrl = "https://csfoodbackend.hostless.app/api/v1";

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
/*                               Token refresh                                */
/* -------------------------------------------------------------------------- */

/**
 * Auth endpoints where a 401 means "bad credentials / bad code / bad token",
 * not "access token expired". Never try to refresh for these.
 */
const NO_REFRESH_PATHS = [
  "/auth/login",
  "/auth/register",
  "/auth/verify-otp",
  "/auth/resend-otp",
  "/auth/refresh",
  "/auth/logout",
  "/auth/reset-password",
];

const shouldSkipRefresh = (url?: string) =>
  !!url && NO_REFRESH_PATHS.some((p) => url.includes(p));

/** Registered by the auth slice so the interceptor can sign the user out. */
let onRefreshFailed: (() => void) | null = null;

export const registerRefreshFailureHandler = (fn: () => void) => {
  onRefreshFailed = fn;
};

class NoRefreshTokenError extends Error {
  code = "NO_REFRESH_TOKEN";
  constructor() {
    super("No refresh token available");
  }
}

/**
 * The backend ROTATES refresh tokens: every /auth/refresh call revokes the
 * token you sent and returns a new one. Re-using a revoked token makes the
 * backend revoke ALL of the user's sessions. So:
 *   1. only one refresh may be in flight at a time (shared promise), and
 *   2. the new refresh token MUST be saved every time.
 *
 * Export this so anything else that needs a refresh (e.g. the slice's
 * refreshSession thunk) goes through the same single-flight path.
 */
let refreshPromise: Promise<string> | null = null;

export const refreshAccessToken = (): Promise<string> => {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      const refreshToken = await tokenStore.getRefresh();
      if (!refreshToken) throw new NoRefreshTokenError();

      // Raw axios on purpose — `api` would re-enter the interceptors.
      const res = await axios.post(
        `${baseUrl}/auth/refresh`,
        { refreshToken },
        { timeout: 15000 },
      );

      // Backend may wrap the payload as { data: {...} }.
      const p = res.data?.data ?? res.data;
      if (!p?.accessToken || !p?.refreshToken) {
        throw new Error("Refresh response is missing tokens");
      }

      await tokenStore.set(p.accessToken, p.refreshToken);
      return p.accessToken as string;
    })().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
};

/** Only a definitive rejection should sign the user out — not a network blip. */
const isAuthRejection = (err: unknown) => {
  if (err instanceof NoRefreshTokenError) return true;
  const status = (err as AxiosError)?.response?.status;
  return status === 401 || status === 403;
};

api.interceptors.response.use(
  (res) => res,
  async (error: AxiosError) => {
    console.log("[api error]", {
      url: `${error.config?.baseURL}${error.config?.url}`,
      code: error.code,
      message: error.message,
      status: error.response?.status,
    });
    const original = error.config as
      (InternalAxiosRequestConfig & { _retry?: boolean }) | undefined;
    const status = error.response?.status;

    if (
      !original ||
      status !== 401 ||
      original._retry ||
      shouldSkipRefresh(original.url)
    ) {
      return Promise.reject(error);
    }

    original._retry = true;
    const sent = String((original.headers as any)?.Authorization ?? "").replace(
      /^Bearer\s+/i,
      "",
    );
    const current = await tokenStore.getAccess();
    if (current && sent && current !== sent) {
      original.headers.Authorization = `Bearer ${current}`;
      return api(original);
    }

    try {
      const newAccess = await refreshAccessToken();
      original.headers.Authorization = `Bearer ${newAccess}`;
      return api(original);
    } catch (refreshErr) {
      if (isAuthRejection(refreshErr)) {
        await tokenStore.clear();
        onRefreshFailed?.();
      }
      return Promise.reject(refreshErr);
    }
  },
);

export default api;
