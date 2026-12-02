import { api, registerRefreshFailureHandler, tokenStore } from "@/services/api";
import { createAsyncThunk, createSlice, type Dispatch } from "@reduxjs/toolkit";

/* ────────────────────────────────────────────────────────────────
 * Types
 * ──────────────────────────────────────────────────────────────── */

/** Mirrors backend `publicUser()` + fields merged in from /auth/me. */
export type AuthUser = {
  id: string;
  email: string;
  type: string;
  status?: string; // "pending_verification" | "active" | "suspended" | "locked"
  emailVerifiedAt?: string | null;
  lastLoginAt?: string | null;
  isOrgWide?: boolean;
  permissions?: string[];
  branchIds?: string[];
  sessionId?: string | null;
};

export type User = AuthUser;

/** Mirrors the Customer document returned by GET /customers/me. */
export type CustomerAddress = {
  _id: string;
  isDefault?: boolean;
  [key: string]: unknown;
};

export type CustomerConsent = {
  type: string;
  granted: boolean;
  at: string;
};

export type CustomerProfile = {
  _id: string;
  email: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  status?: string; // "active" | "deleted" | ...
  emailVerified?: boolean;
  addresses?: CustomerAddress[];
  consents?: CustomerConsent[];
  createdAt?: string;
  updatedAt?: string;
};

export type CustomerAddressInput = Partial<Omit<CustomerAddress, "_id">>;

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

/** OTP purposes used by the backend `requestOtp`. */
export type OtpPurpose = "customer_email_verification" | "customer_login";

type AuthState = {
  user: AuthUser | null;
  token: string | null;
  sessionId: string | null;
  refreshTokenExpiresAt: string | null;
  isAuthenticated: boolean;

  status: AuthStatus;
  error: string | null;
  lastError: AuthError | null;

  // Registration / OTP flow
  otpSent: boolean;
  pendingEmail: string | null;
  customerId: string | null;

  // Customer profile (Customer document linked via User.profileRef)
  customer: CustomerProfile | null;
  customerStatus: AuthStatus;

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
  customer: null,
  customerStatus: "idle",
  sessions: [],
  sessionsLoading: false,
  resetPasswordSucceeded: false,
};

/* ────────────────────────────────────────────────────────────────
 * Helpers
 * ──────────────────────────────────────────────────────────────── */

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

/** Backend lowercases Customer.email but not always User lookups — normalise here. */
const normEmail = (email: string) => email.trim().toLowerCase();

/** loadUserContext returns Sets; if one is serialised it can arrive as `{}`. */
const toStringArray = (v: unknown): string[] =>
  Array.isArray(v) ? (v as string[]) : [];

/* ────────────────────────────────────────────────────────────────
 * Response shapes (match backend auth.service.js)
 * ──────────────────────────────────────────────────────────────── */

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

/** register() → { user: publicUser, customerId, otpSent } */
type RegisterResponse = {
  user: AuthUser;
  customerId: string;
  otpSent: boolean;
};

/** loadUserContext() */
type MeResponse = {
  id: string;
  email: string;
  type: string;
  status?: string;
  isOrgWide: boolean;
  permissions: string[];
  branchIds: string[];
  sessionId: string | null;
  profileRef?: string; // only present if backend adds it to /auth/me
};

type ResetPasswordResponse = { reset: true };
type RevokeOthersResponse = { revokedCount: number };

/* ────────────────────────────────────────────────────────────────
 * Thunks — registration & login
 * ──────────────────────────────────────────────────────────────── */

/**
 * POST /auth/register
 * Backend creates the Customer profile first, then the User login
 * (type "customer", status "pending_verification") and sends an OTP.
 */
export const register = createAsyncThunk<
  RegisterResponse,
  {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    phone?: string;
  },
  { rejectValue: AuthError }
>("auth/register", async (payload, { rejectWithValue }) => {
  try {
    const body = (
      await api.post("/auth/register", {
        email: normEmail(payload.email),
        password: payload.password,
        firstName: payload.firstName.trim(),
        lastName: payload.lastName.trim(),
        phone: payload.phone?.trim() || undefined,
      })
    ).data;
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
    const body = (
      await api.post("/auth/login", {
        email: normEmail(payload.email),
        password: payload.password,
      })
    ).data;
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

/**
 * POST /auth/verify-otp
 * `purpose` is optional — pass it if your verify-otp validator requires it
 * ("customer_email_verification" after register, "customer_login" for OTP login).
 */
export const verifyOTP = createAsyncThunk<
  {
    user: AuthUser;
    token: string;
    sessionId: string;
    refreshTokenExpiresAt: string;
  },
  { email: string; otp: string; purpose?: OtpPurpose },
  { rejectValue: AuthError }
>("auth/verifyOTP", async (payload, { rejectWithValue }) => {
  try {
    const body = (
      await api.post("/otp/verify", {
        email: normEmail(payload.email),
        otp: payload.otp,
        ...(payload.purpose ? { purpose: payload.purpose } : {}),
      })
    ).data;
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
  { email: string; purpose?: OtpPurpose },
  { rejectValue: AuthError }
>("auth/resendOTP", async (payload, { rejectWithValue }) => {
  try {
    const body = (
      await api.post("/otp/request", {
        email: normEmail(payload.email),
        ...(payload.purpose ? { purpose: payload.purpose } : {}),
      })
    ).data;
    return unwrap<{ message: string }>(body);
  } catch (err) {
    return rejectWithValue(rejection(err));
  }
});

/* ────────────────────────────────────────────────────────────────
 * Thunks — session lifecycle
 * ──────────────────────────────────────────────────────────────── */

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
    const p = unwrap<MeResponse>(body);
    return {
      ...p,
      permissions: toStringArray(p.permissions),
      branchIds: toStringArray(p.branchIds),
    };
  } catch (err) {
    return rejectWithValue(rejection(err));
  }
});

export const initializeAuth = createAsyncThunk<
  { user: AuthUser | null; token: string | null; customerId: string | null },
  void,
  { rejectValue: AuthError }
>("auth/initialize", async () => {
  const access = await tokenStore.getAccess();
  const refresh = await tokenStore.getRefresh();
  if (!access && !refresh) return { user: null, token: null, customerId: null };

  try {
    const body = (await api.get("/auth/me")).data;
    const p = unwrap<MeResponse>(body);
    const current = (await tokenStore.getAccess()) ?? "";
    return {
      user: {
        id: p.id,
        email: p.email,
        type: p.type,
        status: p.status,
        isOrgWide: p.isOrgWide,
        permissions: toStringArray(p.permissions),
        branchIds: toStringArray(p.branchIds),
        sessionId: p.sessionId ?? null,
      },
      token: current,
      customerId: p.profileRef ?? null,
    };
  } catch (err: any) {
    // Only discard tokens for real auth failures — keep them on network blips
    const status = err?.response?.status;
    if (status === 401 || status === 403) {
      await tokenStore.clear();
    }
    return { user: null, token: null, customerId: null };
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

/* ────────────────────────────────────────────────────────────────
 * Thunks — customer profile (/customers/me)
 * ──────────────────────────────────────────────────────────────── */

/** GET /customers/me → { data: Customer } */
export const fetchCustomerProfile = createAsyncThunk<
  CustomerProfile,
  void,
  { rejectValue: AuthError }
>("auth/fetchCustomerProfile", async (_, { rejectWithValue }) => {
  try {
    const body = (await api.get("/customers/me")).data;
    return unwrap<CustomerProfile>(body);
  } catch (err) {
    return rejectWithValue(rejection(err));
  }
});

/** PATCH /customers/me → { data: Customer } */
export const updateCustomerProfile = createAsyncThunk<
  CustomerProfile,
  Partial<Pick<CustomerProfile, "firstName" | "lastName" | "phone">>,
  { rejectValue: AuthError }
>("auth/updateCustomerProfile", async (updates, { rejectWithValue }) => {
  try {
    const body = (await api.patch("/customers/me", updates)).data;
    return unwrap<CustomerProfile>(body);
  } catch (err) {
    return rejectWithValue(rejection(err));
  }
});

/** POST /customers/me/addresses → 201 { data: Customer } */
export const addCustomerAddress = createAsyncThunk<
  CustomerProfile,
  CustomerAddressInput,
  { rejectValue: AuthError }
>("auth/addCustomerAddress", async (address, { rejectWithValue }) => {
  try {
    const body = (await api.post("/customers/me/addresses", address)).data;
    return unwrap<CustomerProfile>(body);
  } catch (err) {
    return rejectWithValue(rejection(err));
  }
});

/** PATCH /customers/me/addresses/:addressId → { data: Customer } */
export const updateCustomerAddress = createAsyncThunk<
  CustomerProfile,
  { addressId: string; updates: CustomerAddressInput },
  { rejectValue: AuthError }
>(
  "auth/updateCustomerAddress",
  async ({ addressId, updates }, { rejectWithValue }) => {
    try {
      const body = (
        await api.patch(
          `/customers/me/addresses/${encodeURIComponent(addressId)}`,
          updates,
        )
      ).data;
      return unwrap<CustomerProfile>(body);
    } catch (err) {
      return rejectWithValue(rejection(err));
    }
  },
);

/** DELETE /customers/me/addresses/:addressId → 204 (no body) */
export const removeCustomerAddress = createAsyncThunk<
  { addressId: string },
  { addressId: string },
  { rejectValue: AuthError }
>("auth/removeCustomerAddress", async ({ addressId }, { rejectWithValue }) => {
  try {
    await api.delete(
      `/customers/me/addresses/${encodeURIComponent(addressId)}`,
    );
    return { addressId };
  } catch (err) {
    return rejectWithValue(rejection(err));
  }
});

/* ────────────────────────────────────────────────────────────────
 * Slice
 * ──────────────────────────────────────────────────────────────── */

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
    /** Clear the pending-verification context (e.g. user backs out of OTP screen). */
    clearPendingVerification(state) {
      state.otpSent = false;
      state.pendingEmail = null;
      state.customerId = null;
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
        // otpSent=false means the account exists but the code failed to send:
        // the UI should still go to the OTP screen and offer "Resend".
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
        state.pendingEmail = null;
      })
      .addCase(verifyOTP.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.payload?.message ?? "OTP verification failed";
        state.lastError = action.payload ?? null;
      })

      /* ── resend OTP ───────────────────────────────────────── */
      .addCase(resendOTP.fulfilled, (state) => {
        state.otpSent = true;
        state.error = null;
        state.lastError = null;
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
        state.customer = null;
        state.lastError = action.payload ?? null;
      })

      /* ── me ───────────────────────────────────────────────── */
      .addCase(me.fulfilled, (state, action) => {
        const { profileRef, ...rest } = action.payload;
        state.user = {
          ...(state.user ?? {}),
          ...rest,
        } as AuthUser;
        state.sessionId = action.payload.sessionId ?? state.sessionId;
        if (profileRef) state.customerId = profileRef;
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
        if (action.payload.customerId) {
          state.customerId = action.payload.customerId;
        }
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

      /* ── customer profile ─────────────────────────────────── */
      .addCase(fetchCustomerProfile.pending, (state) => {
        state.customerStatus = "loading";
      })
      .addCase(fetchCustomerProfile.fulfilled, (state, action) => {
        state.customerStatus = "succeeded";
        state.customer = action.payload;
        state.customerId = action.payload._id;
      })
      .addCase(fetchCustomerProfile.rejected, (state, action) => {
        state.customerStatus = "failed";
        state.lastError = action.payload ?? null;
      })
      .addCase(updateCustomerProfile.fulfilled, (state, action) => {
        state.customer = action.payload;
      })
      .addCase(updateCustomerProfile.rejected, (state, action) => {
        state.error = action.payload?.message ?? "Failed to update profile";
        state.lastError = action.payload ?? null;
      })
      .addCase(addCustomerAddress.fulfilled, (state, action) => {
        state.customer = action.payload;
      })
      .addCase(addCustomerAddress.rejected, (state, action) => {
        state.error = action.payload?.message ?? "Failed to add address";
        state.lastError = action.payload ?? null;
      })
      .addCase(updateCustomerAddress.fulfilled, (state, action) => {
        state.customer = action.payload;
      })
      .addCase(updateCustomerAddress.rejected, (state, action) => {
        state.error = action.payload?.message ?? "Failed to update address";
        state.lastError = action.payload ?? null;
      })
      .addCase(removeCustomerAddress.fulfilled, (state, action) => {
        if (state.customer?.addresses) {
          state.customer.addresses = state.customer.addresses.filter(
            (a) => a._id !== action.payload.addressId,
          );
        }
      })
      .addCase(removeCustomerAddress.rejected, (state, action) => {
        state.error = action.payload?.message ?? "Failed to remove address";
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

export const {
  logout,
  clearAuthError,
  clearResetPasswordFlag,
  clearPendingVerification,
} = authSlice.actions;

/** True when the login exists but the email hasn't been verified yet. */
export const selectNeedsVerification = (s: { auth: AuthState }) =>
  s.auth.user?.status === "pending_verification";

export const wireRefreshFailure = (dispatch: Dispatch) => {
  registerRefreshFailureHandler(() => {
    dispatch(logout());
  });
};

export default authSlice.reducer;
