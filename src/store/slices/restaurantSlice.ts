import { baseUrl } from "@/services/api";
import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import axios from "axios";

export type Restaurant = {
  _id: string;
  name: string;
  image?: string;
  description?: string;
  address?: string;
  latitude?: number;
  longitude?: number;
  rating?: number;
};

type RestaurantState = {
  restaurant: Restaurant | null;
  loading: boolean;
  error: string | null;
};

const initialState: RestaurantState = {
  restaurant: null,
  loading: false,
  error: null,
};

export const getRestaurant = createAsyncThunk<
  Restaurant,
  void,
  { rejectValue: string }
>("restaurant/getCurrent", async (_, { rejectWithValue }) => {
  try {
    const res = await axios.get(`${baseUrl}/restaurant/current`);
    return res.data;
  } catch (error: any) {
    return rejectWithValue(
      error?.response?.data?.message || "Failed to fetch restaurant",
    );
  }
});

const restaurantSlice = createSlice({
  name: "restaurant",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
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
      });
  },
});

export default restaurantSlice.reducer;
