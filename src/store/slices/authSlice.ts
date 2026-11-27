// authSlice.ts
import { createAsyncThunk, createSlice, type Dispatch } from "@reduxjs/toolkit";

import { api, registerRefreshFailureHandler, tokenStore } from "@/services/api";

export type Address = {
  _id: string;
  label: string;
  details: string;
  latitude: number;
  longitude: number;
};

export type User = {
  _id: string;
  fullName: string;
  email: string;
  phoneNumber?: string;
  avatar?: string;
  isVerified: boolean;
  addresses?: Address[];
  token: string;
};

type AuthStatus = "idle" | "loading" | "succeeded" | "failed";

type AuthState = {
  user: User | null;
  loading: boolean;
  token: string | null;
  error: string | null;
  status: AuthStatus;
  otpSent: boolean;
  isAuthenticated: boolean;
  addresses: Address[];
  pendingEmail: string | null;
};

const initialState: AuthState = {
  user: null,
  loading: false,
  error: null,
  status: "idle",
  otpSent: false,
  isAuthenticated: false,
  addresses: [],
  pendingEmail: null,
  token: null,
};

type ExtractedAuth = {
  accessToken: string;
  refreshToken: string;
  userData: Omit<User, "token"> | null;
};

const extractAuthPayload = (data: unknown): ExtractedAuth | null => {
  if (!data || typeof data !== "object") return null;
  const d = data as Record<string, any>;

  if (typeof d.accessToken === "string" && d.accessToken) {
    if (typeof d.refreshToken !== "string" || !d.refreshToken) return null;
    return {
      accessToken: d.accessToken,
      refreshToken: d.refreshToken,
      userData: (d.user as Omit<User, "token">) ?? null,
    };
  }

  if (d.token && typeof d.token === "object") {
    const t = d.token as Record<string, any>;
    if (typeof t.accessToken === "string" && t.accessToken) {
      if (typeof t.refreshToken !== "string" || !t.refreshToken) return null;
      return {
        accessToken: t.accessToken,
        refreshToken: t.refreshToken,
        userData: (d.user as Omit<User, "token">) ?? null,
      };
    }
  }

  return null;
};

const toUser = (extracted: ExtractedAuth): User => ({
  ...((extracted.userData ?? {}) as Omit<User, "token">),
  token: extracted.accessToken,
});

export const signup = createAsyncThunk<
  { message: string },
  {
    fullName: string;
    email: string;
    password: string;
    phoneNumber: string;
  },
  { rejectValue: string }
>("auth/signup", async (payload, { rejectWithValue }) => {
  try {
    const { data } = await api.post("/auth/signup", payload);
    return data;
  } catch (error: any) {
    return rejectWithValue(error?.response?.data?.message || "Signup failed");
  }
});

export const verifyOTP = createAsyncThunk<
  User,
  { email: string; otp: string },
  { rejectValue: string }
>("auth/verifyOTP", async (payload, { rejectWithValue }) => {
  try {
    const { data } = await api.post("/auth/verify-otp", payload);
    const extracted = extractAuthPayload(data);

    if (!extracted) {
      return rejectWithValue(
        "Verification succeeded but tokens are missing. Please log in again.",
      );
    }

    await tokenStore.set(extracted.accessToken, extracted.refreshToken);
    return toUser(extracted);
  } catch (error: any) {
    return rejectWithValue(
      error?.response?.data?.message || "OTP verification failed",
    );
  }
});

export const resendOTP = createAsyncThunk<
  { message: string },
  { email: string },
  { rejectValue: string }
>("auth/resendOTP", async (payload, { rejectWithValue }) => {
  try {
    const { data } = await api.post("/auth/resend-otp", payload);
    return data;
  } catch (error: any) {
    return rejectWithValue(
      error?.response?.data?.message || "Resend OTP failed",
    );
  }
});

export const loginUser = createAsyncThunk<
  User,
  { email: string; password: string },
  { rejectValue: string }
>("auth/login", async (payload, { rejectWithValue }) => {
  try {
    const { data } = await api.post("/auth/login", payload);
    const extracted = extractAuthPayload(data);

    if (!extracted) {
      return rejectWithValue("Login succeeded but tokens are missing");
    }

    await tokenStore.set(extracted.accessToken, extracted.refreshToken);
    return toUser(extracted);
  } catch (error: any) {
    return rejectWithValue(
      error?.response?.data?.message || error?.message || "Login failed",
    );
  }
});

export const googleLogin = createAsyncThunk<
  User,
  { token: string },
  { rejectValue: string }
>("auth/googleLogin", async (payload, { rejectWithValue }) => {
  try {
    const { data } = await api.post("/auth/google", payload);
    const extracted = extractAuthPayload(data);

    if (!extracted) {
      return rejectWithValue("Google login succeeded but tokens are missing");
    }

    await tokenStore.set(extracted.accessToken, extracted.refreshToken);
    return toUser(extracted);
  } catch (error: any) {
    return rejectWithValue(
      error?.response?.data?.message || "Google login failed",
    );
  }
});

export const logoutUser = createAsyncThunk<void, void, { rejectValue: string }>(
  "auth/logoutUser",
  async (_, { dispatch }) => {
    try {
      await api.post("/auth/logout");
    } catch {
      // best-effort — local cleanup happens regardless
    } finally {
      await tokenStore.clear();
      dispatch(logout());
    }
  },
);

/* --------------------------- Push token registry -------------------------- */

export const registerPushToken = createAsyncThunk<
  { success: boolean },
  { token: string; device?: string },
  { rejectValue: string }
>("auth/registerPushToken", async (payload, { rejectWithValue }) => {
  try {
    const { data } = await api.post("/auth/register-push-token", payload);
    return data;
  } catch (error: any) {
    return rejectWithValue(
      error?.response?.data?.message || "Push token registration failed",
    );
  }
});

/* ------------------------------- Addresses -------------------------------- */

export const saveUserAddress = createAsyncThunk<
  { addresses?: Address[]; address?: Address; message?: string },
  {
    label: string;
    details: string;
    latitude: number;
    longitude: number;
  },
  { rejectValue: string }
>("user/saveUserAddress", async (payload, { rejectWithValue }) => {
  try {
    const { data } = await api.patch("/users/me/address", payload);
    return data;
  } catch (error: any) {
    return rejectWithValue(
      error?.response?.data?.error ||
        error?.response?.data?.message ||
        "Failed to save address",
    );
  }
});

export const getUserAddress = createAsyncThunk<
  { addresses: Address[] },
  void,
  { rejectValue: string }
>("user/getUserAddress", async (_, { rejectWithValue }) => {
  try {
    const { data } = await api.get("/users/me/address");
    return {
      addresses: Array.isArray(data?.addresses) ? data.addresses : [],
    };
  } catch (error: any) {
    return rejectWithValue(
      error?.response?.data?.error ||
        error?.response?.data?.message ||
        "Failed to fetch address",
    );
  }
});

export const removeUserAddress = createAsyncThunk<
  { addresses: Address[] },
  { addressId: string },
  { rejectValue: string }
>("user/removeUserAddress", async ({ addressId }, { rejectWithValue }) => {
  try {
    const { data } = await api.delete(`/users/me/address/${addressId}`);
    return data;
  } catch (error: any) {
    return rejectWithValue(
      error?.response?.data?.error ||
        error?.response?.data?.message ||
        "Failed to remove address",
    );
  }
});

/* --------------------------- Session hydration ---------------------------- */

/**
 * Runs on app boot. Returns `{ token: null, user: null }` when there is no
 * session — callers should treat that as "show login", not as an error.
 *
 * If the access token is expired but a refresh token exists, the response
 * interceptor in `api.ts` will transparently refresh before this call
 * resolves. If refresh fails, `onRefreshFailed` fires (signs the user out)
 * and this thunk also resolves to a null session.
 */
export const initializeAuth = createAsyncThunk<
  { token: string | null; user: User | null },
  void,
  { rejectValue: string }
>("auth/initialize", async () => {
  const access = await tokenStore.getAccess();
  const refresh = await tokenStore.getRefresh();

  if (!access && !refresh) {
    return { token: null, user: null };
  }

  try {
    const { data } = await api.get("/auth/me");
    const userData = (data?.user ?? data) as Omit<User, "token">;
    const accessToken = (await tokenStore.getAccess()) ?? "";

    return {
      token: accessToken,
      user: { ...userData, token: accessToken },
    };
  } catch {
    await tokenStore.clear();
    return { token: null, user: null };
  }
});

/* -------------------------------------------------------------------------- */
/*                                   Slice                                    */
/* -------------------------------------------------------------------------- */

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    /**
     * Pure state reset. Does NOT touch SecureStore — the interceptor calls
     * this *after* it has already cleared tokens on a failed refresh.
     * For user-initiated logout, dispatch `logoutUser()` instead.
     */
    logout: (state) => {
      state.user = null;
      state.isAuthenticated = false;
      state.addresses = [];
      state.otpSent = false;
      state.status = "idle";
      state.error = null;
      state.pendingEmail = null;
    },
    clearAuthError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      /* ----------------------------- Signup ----------------------------- */
      .addCase(signup.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(signup.fulfilled, (state, action) => {
        state.loading = false;
        state.otpSent = true;
        state.pendingEmail = action.meta.arg.email;
      })
      .addCase(signup.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Signup failed";
      })

      /* ------------------------------ Login ----------------------------- */
      .addCase(loginUser.pending, (state) => {
        state.loading = true;
        state.status = "loading";
        state.error = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.loading = false;
        state.status = "succeeded";
        state.user = action.payload;
        state.isAuthenticated = true;
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.loading = false;
        state.status = "failed";
        state.error = action.payload || "Login failed";
      })

      /* ---------------------------- Verify OTP -------------------------- */
      .addCase(verifyOTP.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(verifyOTP.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload;
        state.isAuthenticated = true;
        state.otpSent = false;
      })
      .addCase(verifyOTP.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "OTP verification failed";
      })

      /* ---------------------------- Resend OTP -------------------------- */
      .addCase(resendOTP.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(resendOTP.fulfilled, (state) => {
        state.loading = false;
        state.otpSent = true;
      })
      .addCase(resendOTP.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Resend OTP failed";
      })

      /* --------------------------- Google login ------------------------- */
      .addCase(googleLogin.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(googleLogin.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload;
        state.isAuthenticated = true;
      })
      .addCase(googleLogin.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Google login failed";
      })

      /* ----------------------------- Logout ----------------------------- */
      .addCase(logoutUser.fulfilled, (state) => {
        state.user = null;
        state.isAuthenticated = false;
        state.addresses = [];
        state.otpSent = false;
        state.status = "idle";
        state.error = null;
        state.pendingEmail = null;
      })

      /* ------------------------ Push token ------------------------------ */
      .addCase(registerPushToken.fulfilled, () => {
        // no state change needed
      })

      /* ---------------------------- Addresses --------------------------- */
      .addCase(saveUserAddress.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(saveUserAddress.fulfilled, (state, action) => {
        state.loading = false;
        if (Array.isArray(action.payload.addresses)) {
          state.addresses = action.payload.addresses;
        } else if (action.payload.address) {
          state.addresses = [...state.addresses, action.payload.address];
        }
      })
      .addCase(saveUserAddress.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Failed to save address";
      })

      .addCase(getUserAddress.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(getUserAddress.fulfilled, (state, action) => {
        state.loading = false;
        state.addresses = action.payload.addresses;
      })
      .addCase(getUserAddress.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Failed to fetch address";
      })

      .addCase(removeUserAddress.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(removeUserAddress.fulfilled, (state, action) => {
        state.loading = false;
        state.addresses = action.payload.addresses;
      })
      .addCase(removeUserAddress.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Failed to remove address";
      })

      /* --------------------- Session hydration -------------------------- */
      .addCase(initializeAuth.pending, (state) => {
        state.status = "loading";
      })
      .addCase(initializeAuth.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.user = action.payload.user;
        state.isAuthenticated = !!action.payload.user;
      })
      .addCase(initializeAuth.rejected, (state) => {
        state.status = "failed";
        state.isAuthenticated = false;
      });
  },
});

export const { logout, clearAuthError } = authSlice.actions;

export const wireRefreshFailure = (dispatch: Dispatch) => {
  registerRefreshFailureHandler(() => {
    dispatch(logout());
  });
};

export default authSlice.reducer;
