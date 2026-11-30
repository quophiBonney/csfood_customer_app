import { api, registerRefreshFailureHandler, tokenStore } from "@/services/api";
import { createAsyncThunk, createSlice, type Dispatch } from "@reduxjs/toolkit";

export type AuthUser = {
  id: string;
  email: string;
  type: string;
  status?: string;
  emailVerifiedAt?: string | null;
  lastLoginAt?: string | null;
  isOrgWide?: boolean;
  permissions?: string[];
  branchIds?: string[];
  sessionId?: string | null;
};

export type User = AuthUser;

export type SessionInfo = {
  sessionId: string;
  userAgent?: string;
  ip?: string;
  createdAt: string;
  lastActiveAt: string;
  expiresAt: string;
  isCurrent: boolean;
};

export type AuthError = {
  code: string;
  message: string;
  requestId?: string;
};

export type AuthStatus = "idle" | "loading" | "succeeded" | "failed";

type AuthState = {
  user: AuthUser | null;
  token: string | null;
  sessionId: string | null;
  refreshTokenExpiresAt: string | null;
  isAuthenticated: boolean;

  status: AuthStatus;
  error: string | null;
  lastError: AuthError | null;
  otpSent: boolean;
  pendingEmail: string | null;
  customerId: string | null;
  sessions: SessionInfo[];
  sessionsLoading: boolean;
  resetPasswordSucceeded: boolean;
};

const initialState: AuthState = {
  user: null,
  token: null,
  sessionId: null,
  refreshTokenExpiresAt: null,
  isAuthenticated: false,
  status: "idle",
  error: null,
  lastError: null,
  otpSent: false,
  pendingEmail: null,
  customerId: null,
  sessions: [],
  sessionsLoading: false,
  resetPasswordSucceeded: false,
};

function unwrap<T>(body: unknown): T {
  if (body && typeof body === "object" && "data" in (body as any)) {
    return (body as any).data as T;
  }
  return body as T;
}
function rejection(err: any): AuthError {
  const res = err?.response;
  const body = res?.data;
  const e = body?.error ?? body ?? {};
  return {
    code: e?.code ?? res?.status?.toString() ?? "NETWORK_ERROR",
    message: e?.message ?? err?.message ?? "Request failed",
    requestId: e?.requestId,
  };
}

type LoginResponse = {
  user: AuthUser;
  accessToken: string;
  refreshToken: string;
  refreshTokenExpiresAt: string;
  sessionId: string;
};

type RefreshResponse = {
  user: AuthUser;
  accessToken: string;
  refreshToken: string;
  refreshTokenExpiresAt: string;
};

type RegisterResponse = {
  user: AuthUser;
  customerId: string;
  otpSent: boolean;
};

type MeResponse = {
  id: string;
  email: string;
  type: string;
  isOrgWide: boolean;
  permissions: string[];
  branchIds: string[];
  sessionId: string | null;
};

type ResetPasswordResponse = { reset: true };
type RevokeOthersResponse = { revokedCount: number };

export const register = createAsyncThunk<
  RegisterResponse,
  { email: string; password: string },
  { rejectValue: AuthError }
>("auth/register", async (payload, { rejectWithValue }) => {
  try {
    const body = (await api.post("/auth/register", payload)).data;
    return unwrap<RegisterResponse>(body);
  } catch (err) {
    return rejectWithValue(rejection(err));
  }
});
export const signup = register;

export const login = createAsyncThunk<
  {
    user: AuthUser;
    token: string;
    sessionId: string;
    refreshTokenExpiresAt: string;
  },
  { email: string; password: string },
  { rejectValue: AuthError }
>("auth/login", async (payload, { rejectWithValue }) => {
  try {
    const body = (await api.post("/auth/login", payload)).data;
    const p = unwrap<LoginResponse>(body);
    if (!p?.accessToken || !p?.refreshToken) {
      return rejectWithValue({
        code: "TOKENS_MISSING",
        message: "Login succeeded but tokens were not returned",
      });
    }
    await tokenStore.set(p.accessToken, p.refreshToken);
    return {
      user: p.user,
      token: p.accessToken,
      sessionId: p.sessionId,
      refreshTokenExpiresAt: p.refreshTokenExpiresAt,
    };
  } catch (err) {
    return rejectWithValue(rejection(err));
  }
});

export const loginUser = login;
export const verifyOTP = createAsyncThunk<
  {
    user: AuthUser;
    token: string;
    sessionId: string;
    refreshTokenExpiresAt: string;
  },
  { email: string; otp: string },
  { rejectValue: AuthError }
>("auth/verifyOTP", async (payload, { rejectWithValue }) => {
  try {
    const body = (await api.post("/auth/verify-otp", payload)).data;
    const p = unwrap<LoginResponse>(body);
    if (!p?.accessToken || !p?.refreshToken) {
      return rejectWithValue({
        code: "TOKENS_MISSING",
        message: "Verification succeeded but tokens are missing",
      });
    }
    await tokenStore.set(p.accessToken, p.refreshToken);
    return {
      user: p.user,
      token: p.accessToken,
      sessionId: p.sessionId,
      refreshTokenExpiresAt: p.refreshTokenExpiresAt,
    };
  } catch (err) {
    return rejectWithValue(rejection(err));
  }
});

export const resendOTP = createAsyncThunk<
  { message: string },
  { email: string },
  { rejectValue: AuthError }
>("auth/resendOTP", async (payload, { rejectWithValue }) => {
  try {
    const body = (await api.post("/auth/resend-otp", payload)).data;
    return unwrap<{ message: string }>(body);
  } catch (err) {
    return rejectWithValue(rejection(err));
  }
});

export const refreshSession = createAsyncThunk<
  { user: AuthUser; token: string; refreshTokenExpiresAt: string },
  { refreshToken?: string } | void,
  { rejectValue: AuthError }
>("auth/refreshSession", async (arg, { rejectWithValue }) => {
  try {
    const rt =
      (arg as { refreshToken?: string } | void)?.refreshToken ??
      (await tokenStore.getRefresh()) ??
      "";
    if (!rt) {
      return rejectWithValue({
        code: "NO_REFRESH_TOKEN",
        message: "No refresh token available",
      });
    }
    const body = (await api.post("/auth/refresh", { refreshToken: rt })).data;
    const p = unwrap<RefreshResponse>(body);
    await tokenStore.set(p.accessToken, p.refreshToken);
    return {
      user: p.user,
      token: p.accessToken,
      refreshTokenExpiresAt: p.refreshTokenExpiresAt,
    };
  } catch (err) {
    return rejectWithValue(rejection(err));
  }
});

export const logoutUser = createAsyncThunk<
  void,
  void,
  { rejectValue: AuthError }
>("auth/logoutUser", async () => {
  try {
    const rt = await tokenStore.getRefresh();
    if (rt) {
      await api.post("/auth/logout", { refreshToken: rt });
    }
  } catch {
  } finally {
    await tokenStore.clear();
  }
});

export const me = createAsyncThunk<
  MeResponse,
  void,
  { rejectValue: AuthError }
>("auth/me", async (_, { rejectWithValue }) => {
  try {
    const body = (await api.get("/auth/me")).data;
    return unwrap<MeResponse>(body);
  } catch (err) {
    return rejectWithValue(rejection(err));
  }
});
export const initializeAuth = createAsyncThunk<
  { user: AuthUser | null; token: string | null },
  void,
  { rejectValue: AuthError }
>("auth/initialize", async () => {
  const access = await tokenStore.getAccess();
  const refresh = await tokenStore.getRefresh();
  if (!access && !refresh) return { user: null, token: null };

  try {
    const body = (await api.get("/auth/me")).data;
    const p = unwrap<MeResponse>(body);
    const current = (await tokenStore.getAccess()) ?? "";
    return {
      user: {
        id: p.id,
        email: p.email,
        type: p.type,
        isOrgWide: p.isOrgWide,
        permissions: p.permissions ?? [],
        branchIds: p.branchIds ?? [],
        sessionId: p.sessionId ?? null,
      },
      token: current,
    };
  } catch (err: any) {
    // Only discard tokens for real auth failures — keep them on network blips
    const status = err?.response?.status;
    if (status === 401 || status === 403) {
      await tokenStore.clear();
    }
    return { user: null, token: null };
  }
});

export const resetPassword = createAsyncThunk<
  ResetPasswordResponse,
  { resetToken: string; newPassword: string },
  { rejectValue: AuthError }
>("auth/resetPassword", async (payload, { rejectWithValue }) => {
  try {
    const body = (await api.post("/auth/reset-password", payload)).data;
    return unwrap<ResetPasswordResponse>(body);
  } catch (err) {
    return rejectWithValue(rejection(err));
  }
});
export const listSessions = createAsyncThunk<
  SessionInfo[],
  void,
  { rejectValue: AuthError }
>("auth/listSessions", async (_, { rejectWithValue }) => {
  try {
    const body = (await api.get("/auth/sessions")).data;
    return unwrap<SessionInfo[]>(body) ?? [];
  } catch (err) {
    return rejectWithValue(rejection(err));
  }
});

/**
 * DELETE /auth/sessions/:sessionId
 * Response: 204
 */
export const revokeSession = createAsyncThunk<
  { sessionId: string },
  { sessionId: string },
  { rejectValue: AuthError }
>("auth/revokeSession", async ({ sessionId }, { rejectWithValue }) => {
  try {
    await api.delete(`/auth/sessions/${encodeURIComponent(sessionId)}`);
    return { sessionId };
  } catch (err) {
    return rejectWithValue(rejection(err));
  }
});

/**
 * POST /auth/sessions/revoke-others
 * Response: { revokedCount }
 */
export const revokeOtherSessions = createAsyncThunk<
  RevokeOthersResponse,
  void,
  { rejectValue: AuthError }
>("auth/revokeOtherSessions", async (_, { rejectWithValue }) => {
  try {
    const body = (await api.post("/auth/sessions/revoke-others", {})).data;
    return unwrap<RevokeOthersResponse>(body);
  } catch (err) {
    return rejectWithValue(rejection(err));
  }
});

export const deleteAccount = createAsyncThunk<
  void,
  { password: string },
  { rejectValue: AuthError }
>("auth/deleteAccount", async ({ password }, { rejectWithValue }) => {
  try {
    await api.delete("/auth/account", { data: { password } });
    await tokenStore.clear();
  } catch (err) {
    return rejectWithValue(rejection(err));
  }
});

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    /** Pure state reset. Does NOT touch SecureStore. */
    logout(state) {
      Object.assign(state, initialState);
    },
    clearAuthError(state) {
      state.error = null;
      state.lastError = null;
    },
    clearResetPasswordFlag(state) {
      state.resetPasswordSucceeded = false;
    },
  },
  extraReducers: (builder) => {
    builder
      /* ── register ─────────────────────────────────────────── */
      .addCase(register.pending, (state) => {
        state.status = "loading";
        state.error = null;
        state.lastError = null;
      })
      .addCase(register.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.otpSent = action.payload.otpSent;
        state.pendingEmail = action.payload.user.email;
        state.customerId = action.payload.customerId;
        // No tokens yet — not authenticated until verifyOTP/login succeeds.
      })
      .addCase(register.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.payload?.message ?? "Registration failed";
        state.lastError = action.payload ?? null;
      })

      /* ── login ────────────────────────────────────────────── */
      .addCase(login.pending, (state) => {
        state.status = "loading";
        state.error = null;
        state.lastError = null;
      })
      .addCase(login.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.user = action.payload.user;
        state.token = action.payload.token;
        state.sessionId = action.payload.sessionId;
        state.refreshTokenExpiresAt = action.payload.refreshTokenExpiresAt;
        state.isAuthenticated = true;
        state.otpSent = false;
        state.pendingEmail = null;
      })
      .addCase(login.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.payload?.message ?? "Login failed";
        state.lastError = action.payload ?? null;
        state.isAuthenticated = false;
      })

      /* ── verify OTP ───────────────────────────────────────── */
      .addCase(verifyOTP.pending, (state) => {
        state.status = "loading";
        state.error = null;
        state.lastError = null;
      })
      .addCase(verifyOTP.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.user = action.payload.user;
        state.token = action.payload.token;
        state.sessionId = action.payload.sessionId;
        state.refreshTokenExpiresAt = action.payload.refreshTokenExpiresAt;
        state.isAuthenticated = true;
        state.otpSent = false;
      })
      .addCase(verifyOTP.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.payload?.message ?? "OTP verification failed";
        state.lastError = action.payload ?? null;
      })

      /* ── resend OTP ───────────────────────────────────────── */
      .addCase(resendOTP.fulfilled, (state) => {
        state.otpSent = true;
      })
      .addCase(resendOTP.rejected, (state, action) => {
        state.error = action.payload?.message ?? "Resend OTP failed";
        state.lastError = action.payload ?? null;
      })

      /* ── refresh ──────────────────────────────────────────── */
      .addCase(refreshSession.fulfilled, (state, action) => {
        state.user = {
          ...(state.user ?? {}),
          ...action.payload.user,
        } as AuthUser;
        state.token = action.payload.token;
        state.refreshTokenExpiresAt = action.payload.refreshTokenExpiresAt;
        state.isAuthenticated = true;
      })
      .addCase(refreshSession.rejected, (state, action) => {
        state.isAuthenticated = false;
        state.user = null;
        state.token = null;
        state.sessionId = null;
        state.lastError = action.payload ?? null;
      })

      /* ── me ───────────────────────────────────────────────── */
      .addCase(me.fulfilled, (state, action) => {
        state.user = {
          ...(state.user ?? {}),
          ...action.payload,
        } as AuthUser;
        state.sessionId = action.payload.sessionId ?? state.sessionId;
      })
      .addCase(me.rejected, (state, action) => {
        state.lastError = action.payload ?? null;
      })

      /* ── initializeAuth ───────────────────────────────────── */
      .addCase(initializeAuth.pending, (state) => {
        state.status = "loading";
      })
      .addCase(initializeAuth.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.user = action.payload.user;
        state.token = action.payload.token;
        state.sessionId = action.payload.user?.sessionId ?? null;
        state.isAuthenticated = !!action.payload.user;
      })
      .addCase(initializeAuth.rejected, (state) => {
        state.status = "failed";
        state.user = null;
        state.token = null;
        state.sessionId = null;
        state.isAuthenticated = false;
      })

      /* ── resetPassword ────────────────────────────────────── */
      .addCase(resetPassword.pending, (state) => {
        state.error = null;
        state.lastError = null;
        state.resetPasswordSucceeded = false;
      })
      .addCase(resetPassword.fulfilled, (state) => {
        state.resetPasswordSucceeded = true;
      })
      .addCase(resetPassword.rejected, (state, action) => {
        state.error = action.payload?.message ?? "Password reset failed";
        state.lastError = action.payload ?? null;
      })

      /* ── sessions ─────────────────────────────────────────── */
      .addCase(listSessions.pending, (state) => {
        state.sessionsLoading = true;
        state.lastError = null;
      })
      .addCase(listSessions.fulfilled, (state, action) => {
        state.sessionsLoading = false;
        state.sessions = action.payload;
      })
      .addCase(listSessions.rejected, (state, action) => {
        state.sessionsLoading = false;
        state.lastError = action.payload ?? null;
      })
      .addCase(revokeSession.fulfilled, (state, action) => {
        state.sessions = state.sessions.filter(
          (s) => s.sessionId !== action.payload.sessionId,
        );
      })
      .addCase(revokeSession.rejected, (state, action) => {
        state.lastError = action.payload ?? null;
      })
      .addCase(revokeOtherSessions.fulfilled, (state) => {
        state.sessions = state.sessions.filter((s) => s.isCurrent);
      })
      .addCase(revokeOtherSessions.rejected, (state, action) => {
        state.lastError = action.payload ?? null;
      })

      /* ── logoutUser (reset on success) ────────────────────── */
      .addCase(logoutUser.fulfilled, (state) => {
        Object.assign(state, initialState);
      })

      /* ── deleteAccount (reset on success) ─────────────────── */
      .addCase(deleteAccount.fulfilled, (state) => {
        Object.assign(state, initialState);
      })
      .addCase(deleteAccount.rejected, (state, action) => {
        state.error = action.payload?.message ?? "Failed to delete account";
        state.lastError = action.payload ?? null;
      });
  },
});

export const { logout, clearAuthError, clearResetPasswordFlag } =
  authSlice.actions;

export const wireRefreshFailure = (dispatch: Dispatch) => {
  registerRefreshFailureHandler(() => {
    dispatch(logout());
  });
};

export default authSlice.reducer;
