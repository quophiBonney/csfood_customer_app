import { baseUrl } from "@/services/api";
import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import axios from "axios";

export type RestaurantContact = {
  phone?: string;
  email?: string;
  website?: string;
};

export type RestaurantBranding = {
  logoUrl?: string;
  coverUrl?: string;
  primaryColor?: string; // hex, e.g. "#FF5500"
};

export type RestaurantSettlement = {
  bankName?: string;
  accountName?: string;
  accountNumber?: string;
};

export type Restaurant = {
  _id: string;
  singletonKey?: string;
  name: string;
  legalName?: string;
  tagline?: string;
  currency?: string; // 3-letter ISO code, uppercase
  timezone?: string;
  contact?: RestaurantContact;
  branding?: RestaurantBranding;
  settlement?: RestaurantSettlement;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
};

// Matches updateRestaurantSchema: every field optional, nested objects strict.
export type UpdateRestaurantPayload = Partial<
  Pick<
    Restaurant,
    "name" | "legalName" | "tagline" | "currency" | "timezone" | "isActive"
  >
> & {
  contact?: RestaurantContact;
  branding?: RestaurantBranding;
  settlement?: RestaurantSettlement;
};

type RestaurantState = {
  restaurant: Restaurant | null;
  loading: boolean;
  updating: boolean;
  error: string | null;
};

const initialState: RestaurantState = {
  restaurant: null,
  loading: false,
  updating: false,
  error: null,
};

// Adjust to match your restaurant router's mount path.
const RESTAURANT_URL = `${baseUrl}/restaurant`;

export const getRestaurant = createAsyncThunk<
  Restaurant,
  void,
  { rejectValue: string }
>("restaurant/get", async (_, { rejectWithValue }) => {
  try {
    const res = await axios.get(RESTAURANT_URL);
    return res.data.data as Restaurant;
  } catch (error: any) {
    return rejectWithValue(
      error?.response?.data?.message || "Failed to fetch restaurant",
    );
  }
});

export const updateRestaurant = createAsyncThunk<
  Restaurant,
  UpdateRestaurantPayload,
  { rejectValue: string }
>("restaurant/update", async (patch, { rejectWithValue }) => {
  try {
    const res = await axios.patch(RESTAURANT_URL, patch);
    return res.data.data as Restaurant;
  } catch (error: any) {
    return rejectWithValue(
      error?.response?.data?.message || "Failed to update restaurant",
    );
  }
});

const restaurantSlice = createSlice({
  name: "restaurant",
  initialState,
  reducers: {
    clearRestaurantError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // get
      .addCase(getRestaurant.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(getRestaurant.fulfilled, (state, action) => {
        state.loading = false;
        state.restaurant = action.payload;
      })
      .addCase(getRestaurant.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Failed to fetch restaurant";
      })
      // update
      .addCase(updateRestaurant.pending, (state) => {
        state.updating = true;
        state.error = null;
      })
      .addCase(updateRestaurant.fulfilled, (state, action) => {
        state.updating = false;
        state.restaurant = action.payload;
      })
      .addCase(updateRestaurant.rejected, (state, action) => {
        state.updating = false;
        state.error = action.payload || "Failed to update restaurant";
      });
  },
});

export const { clearRestaurantError } = restaurantSlice.actions;
export default restaurantSlice.reducer;
