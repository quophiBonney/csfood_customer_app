import { createSlice, PayloadAction } from "@reduxjs/toolkit";

export type MenuItem = {
  _id: string;
  name: string;
  price: number;
  image?: string;
  rating?: number;
  averageRating?: number;
  isAvailable?: boolean;
  restaurantId?: string;
  description?: string;
};

type SelectedItemState = {
  item: MenuItem | null;
};

const initialState: SelectedItemState = {
  item: null,
};

const selectedItemSlice = createSlice({
  name: "selectedItem",
  initialState,
  reducers: {
    setSelectedItem: (state, action: PayloadAction<MenuItem>) => {
      state.item = action.payload;
    },
    clearSelectedItem: (state) => {
      state.item = null;
    },
  },
});

export const { setSelectedItem, clearSelectedItem } = selectedItemSlice.actions;
export default selectedItemSlice.reducer;
