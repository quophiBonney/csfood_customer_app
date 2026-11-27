import { api } from "@/services/api";
import { createAsyncThunk, createSlice, PayloadAction } from "@reduxjs/toolkit";

/* ================= TYPES ================= */

export type BranchItem = {
  _id: string;
  restaurantId: string;
  name: string;
  city: string;
  address: string;
  phone: string;
  isOpen: boolean;
  deliveryRadiusKm: number;
  isActive: boolean;
  location?: {
    type: "Point";
    coordinates: [number, number]; // [longitude, latitude]
  };
};

type BranchState = {
  branches: BranchItem[];
  selectedBranch: BranchItem | null;
  restaurantId: string;
  loading: boolean;
  error: string | null;
};

/* ================= INITIAL STATE ================= */

const initialState: BranchState = {
  branches: [],
  selectedBranch: null,
  restaurantId: "", // default empty string
  loading: false,
  error: null,
};
export const getBranchesByRestaurant = createAsyncThunk<
  BranchItem[],
  string,
  { rejectValue: string }
>(
  "branch/getBranchesByRestaurant",
  async (restaurantId, { rejectWithValue }) => {
    try {
      const res = await api.get(`/branches/${restaurantId}`);

      const data = res.data;

      // ✅ normalize response shape
      return Array.isArray(data) ? data : data?.branches || data?.data || [];
    } catch (error: any) {
      return rejectWithValue(
        error?.response?.data?.message ||
          error?.response?.data?.error ||
          "Failed to fetch branches",
      );
    }
  },
);

/* ================= SLICE ================= */

const branchSlice = createSlice({
  name: "branch",
  initialState,
  reducers: {
    setSelectedBranch: (state, action: PayloadAction<BranchItem | null>) => {
      state.selectedBranch = action.payload;
    },
    clearSelectedBranch: (state) => {
      state.selectedBranch = null;
    },
    clearBranchError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(getBranchesByRestaurant.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(getBranchesByRestaurant.fulfilled, (state, action) => {
        state.loading = false;
        state.branches = action.payload;
      })
      .addCase(getBranchesByRestaurant.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Failed to fetch branches";
      });
  },
});

/* ================= EXPORTS ================= */

export const { setSelectedBranch, clearSelectedBranch, clearBranchError } =
  branchSlice.actions;

export default branchSlice.reducer;
