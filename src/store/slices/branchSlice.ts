// store/slices/branchSlice.ts
import { api } from "@/services/api";
import {
  createAsyncThunk,
  createSelector,
  createSlice,
  type PayloadAction,
} from "@reduxjs/toolkit";

/* ================= TYPES (mirror backend model) ================= */

export type BranchOperationalStatus =
  "open" | "closed" | "busy" | "temporarily_closed";

export type BranchLocation = {
  type: "Point";
  coordinates: [number, number]; // [longitude, latitude]
};

export type BranchItem = {
  _id: string;
  restaurantId: string;
  code: string;
  name: string;
  city: string;
  address: string;
  phone: string;
  isOpen: boolean;
  isActive: boolean;
  operationalStatus: BranchOperationalStatus;
  deliveryRadiusKm: number;
  location?: BranchLocation;
  createdAt?: string;
  updatedAt?: string;
};

/** Body for POST /branches */
export type CreateBranchPayload = {
  code: string;
  name: string;
  city: string;
  address: string;
  phone: string;
  deliveryRadiusKm: number;
  restaurantId?: string;
  isOpen?: boolean;
  isActive?: boolean;
  operationalStatus?: BranchOperationalStatus;
  location?: BranchLocation;
};

/** Body for PATCH /branches/:id — id sits at the top level so thunks are one-arg */
export type UpdateBranchPayload = { id: string } & Partial<
  Omit<CreateBranchPayload, "restaurantId">
>;

type BranchState = {
  branches: BranchItem[];
  selectedBranch: BranchItem | null;
  /** GET /branches (list) and GET /branches/:id in flight */
  loading: boolean;
  /** POST / PATCH / DELETE in flight */
  submitting: boolean;
  error: string | null;
};

const initialState: BranchState = {
  branches: [],
  selectedBranch: null,
  loading: false,
  submitting: false,
  error: null,
};

/* ================= HELPERS ================= */

/** Accepts `[...]`, `{ data: [...] }` or `{ data: { branches: [...] } }`. */
function unwrapList<T>(body: any, key: string): T[] {
  const d = body?.data ?? body;
  if (Array.isArray(d)) return d as T[];
  if (Array.isArray(d?.[key])) return d[key] as T[];
  return [];
}

/** Accepts `{...}`, `{ data: {...} }` or `{ data: { branch: {...} } }`. */
function unwrapOne<T>(body: any, key = "branch"): T | null {
  const d = body?.data ?? body;
  if (!d || typeof d !== "object") return null;
  if (d[key] && typeof d[key] === "object") return d[key] as T;
  return d as T;
}

function errorMessage(err: any, fallback: string): string {
  const body = err?.response?.data;
  const e = body?.error ?? body;
  if (typeof e === "string") return e;
  return e?.message ?? err?.message ?? fallback;
}

const normalizeBranch = (b: any): BranchItem => ({
  _id: String(b._id),
  restaurantId: String(
    typeof b.restaurantId === "object" && b.restaurantId !== null
      ? (b.restaurantId._id ?? b.restaurantId.id ?? "")
      : (b.restaurantId ?? ""),
  ),
  code: b.code ?? "",
  name: b.name ?? "",
  city: b.city ?? "",
  address: b.address ?? "",
  phone: b.phone ?? "",
  isOpen: !!b.isOpen,
  isActive: b.isActive ?? true,
  operationalStatus: (b.operationalStatus as BranchOperationalStatus) ?? "open",
  deliveryRadiusKm: b.deliveryRadiusKm ?? 0,
  location:
    b.location?.coordinates?.length === 2
      ? { type: "Point", coordinates: b.location.coordinates }
      : undefined,
  createdAt: b.createdAt,
  updatedAt: b.updatedAt,
});

export const fetchBranches = createAsyncThunk<
  BranchItem[],
  { includeInactive?: boolean } | undefined,
  { rejectValue: string }
>("branch/fetchBranches", async (args, { rejectWithValue }) => {
  try {
    const res = await api.get("/branches", {
      params: args?.includeInactive ? { includeInactive: true } : undefined,
    });
    return unwrapList<any>(res.data, "branches").map(normalizeBranch);
  } catch (err) {
    return rejectWithValue(errorMessage(err, "Failed to load branches"));
  }
});

/** GET /branches/:id */
export const fetchBranchById = createAsyncThunk<
  BranchItem,
  string,
  { rejectValue: string }
>("branch/fetchBranchById", async (id, { rejectWithValue }) => {
  if (!id) return rejectWithValue("Branch id is required.");
  try {
    const res = await api.get(`/branches/${id}`);
    const data = unwrapOne<any>(res.data);
    if (!data) return rejectWithValue("Branch not found.");
    return normalizeBranch(data);
  } catch (err) {
    return rejectWithValue(errorMessage(err, "Failed to load branch"));
  }
});

/** POST /branches — admin only (`branches.manage`) */
export const createBranch = createAsyncThunk<
  BranchItem,
  CreateBranchPayload,
  { rejectValue: string }
>("branch/createBranch", async (payload, { rejectWithValue }) => {
  try {
    const res = await api.post("/branches", payload);
    const data = unwrapOne<any>(res.data);
    if (!data) return rejectWithValue("Branch was not created.");
    return normalizeBranch(data);
  } catch (err) {
    return rejectWithValue(errorMessage(err, "Failed to create branch"));
  }
});

/** PATCH /branches/:id — admin only */
export const updateBranch = createAsyncThunk<
  BranchItem,
  UpdateBranchPayload,
  { rejectValue: string }
>("branch/updateBranch", async ({ id, ...patch }, { rejectWithValue }) => {
  if (!id) return rejectWithValue("Branch id is required.");
  try {
    const res = await api.patch(`/branches/${id}`, patch);
    const data = unwrapOne<any>(res.data);
    if (!data) return rejectWithValue("Branch was not updated.");
    return normalizeBranch(data);
  } catch (err) {
    return rejectWithValue(errorMessage(err, "Failed to update branch"));
  }
});

export const deactivateBranch = createAsyncThunk<
  BranchItem,
  string,
  { rejectValue: string }
>("branch/deactivateBranch", async (id, { rejectWithValue }) => {
  if (!id) return rejectWithValue("Branch id is required.");
  try {
    const res = await api.delete(`/branches/${id}`);
    const data = unwrapOne<any>(res.data);
    if (!data) return rejectWithValue("Branch was not deactivated.");
    return normalizeBranch(data);
  } catch (err) {
    return rejectWithValue(errorMessage(err, "Failed to deactivate branch"));
  }
});

/* ================= SLICE ================= */

const branchSlice = createSlice({
  name: "branch",
  initialState,
  reducers: {
    setSelectedBranch(state, action: PayloadAction<BranchItem | null>) {
      state.selectedBranch = action.payload;
    },
    /** Convenience: select by id from the already-loaded list. */
    setSelectedBranchById(state, action: PayloadAction<string | null>) {
      state.selectedBranch =
        state.branches.find((b) => b._id === action.payload) ?? null;
    },
    clearSelectedBranch(state) {
      state.selectedBranch = null;
    },
    clearBranchError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchBranches.fulfilled, (state, action) => {
        state.loading = false;
        state.branches = action.payload;

        if (!state.selectedBranch && action.payload.length > 0) {
          state.selectedBranch =
            action.payload.find(
              (b) => b.isActive && b.operationalStatus !== "closed",
            ) ?? action.payload[0];
        } else if (state.selectedBranch) {
          state.selectedBranch =
            action.payload.find((b) => b._id === state.selectedBranch!._id) ??
            state.selectedBranch;
        }
      })
      .addCase(fetchBranches.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchBranches.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload ?? "Failed to load branches";
      })

      /* ── single ───────────────────────────────────────── */
      .addCase(fetchBranchById.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchBranchById.fulfilled, (state, action) => {
        state.loading = false;
        const idx = state.branches.findIndex(
          (b) => b._id === action.payload._id,
        );
        if (idx !== -1) state.branches[idx] = action.payload;
        else state.branches.unshift(action.payload);

        if (!state.selectedBranch) state.selectedBranch = action.payload;
      })
      .addCase(fetchBranchById.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload ?? "Failed to load branch";
      })

      /* ── create ───────────────────────────────────────── */
      .addCase(createBranch.pending, (state) => {
        state.submitting = true;
        state.error = null;
      })
      .addCase(createBranch.fulfilled, (state, action) => {
        state.submitting = false;
        state.branches.unshift(action.payload);
      })
      .addCase(createBranch.rejected, (state, action) => {
        state.submitting = false;
        state.error = action.payload ?? "Failed to create branch";
      })

      /* ── update ───────────────────────────────────────── */
      .addCase(updateBranch.pending, (state) => {
        state.submitting = true;
        state.error = null;
      })
      .addCase(updateBranch.fulfilled, (state, action) => {
        state.submitting = false;
        const idx = state.branches.findIndex(
          (b) => b._id === action.payload._id,
        );
        if (idx !== -1) state.branches[idx] = action.payload;
        if (state.selectedBranch?._id === action.payload._id) {
          state.selectedBranch = action.payload;
        }
      })
      .addCase(updateBranch.rejected, (state, action) => {
        state.submitting = false;
        state.error = action.payload ?? "Failed to update branch";
      })

      /* ── deactivate (soft delete) ─────────────────────── */
      .addCase(deactivateBranch.pending, (state) => {
        state.submitting = true;
        state.error = null;
      })
      .addCase(deactivateBranch.fulfilled, (state, action) => {
        state.submitting = false;
        const idx = state.branches.findIndex(
          (b) => b._id === action.payload._id,
        );
        if (idx !== -1) state.branches[idx] = action.payload;
        if (state.selectedBranch?._id === action.payload._id) {
          state.selectedBranch = null;
        }
      })
      .addCase(deactivateBranch.rejected, (state, action) => {
        state.submitting = false;
        state.error = action.payload ?? "Failed to deactivate branch";
      });
  },
});

export const {
  setSelectedBranch,
  setSelectedBranchById,
  clearSelectedBranch,
  clearBranchError,
} = branchSlice.actions;

export default branchSlice.reducer;

/* ================= SELECTORS ================= */

type S = { branch: BranchState };

export const selectBranches = (s: S) => s.branch.branches;
export const selectSelectedBranch = (s: S) => s.branch.selectedBranch;
export const selectBranchLoading = (s: S) => s.branch.loading;
export const selectBranchSubmitting = (s: S) => s.branch.submitting;
export const selectBranchError = (s: S) => s.branch.error;

export const selectBranchById = (s: S, id: string) =>
  s.branch.branches.find((b) => b._id === id);

export const selectActiveBranches = createSelector([selectBranches], (list) =>
  list.filter((b) => b.isActive && b.operationalStatus !== "closed"),
);

export const selectBranchesByRestaurant = createSelector(
  [selectBranches, (_: S, restaurantId: string) => restaurantId],
  (list, restaurantId) =>
    restaurantId ? list.filter((b) => b.restaurantId === restaurantId) : list,
);
