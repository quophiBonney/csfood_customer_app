import { createSlice, PayloadAction } from "@reduxjs/toolkit";

export type DeliveryAddress = {
  _id: string;
  label: string;
  details: string;
  latitude: number;
  longitude: number;
};

type DeliveryLocationState = {
  selectedAddress: DeliveryAddress | null;
};

const initialState: DeliveryLocationState = {
  selectedAddress: null,
};

const deliveryLocationSlice = createSlice({
  name: "deliveryLocation",
  initialState,
  reducers: {
    setSelectedDeliveryAddress: (
      state,
      action: PayloadAction<DeliveryAddress | null>,
    ) => {
      state.selectedAddress = action.payload;
    },
    clearSelectedDeliveryAddress: (state) => {
      state.selectedAddress = null;
    },
  },
});

export const { setSelectedDeliveryAddress, clearSelectedDeliveryAddress } =
  deliveryLocationSlice.actions;
type Rootish = { deliveryLocation: DeliveryLocationState };
export const selectSelectedAddress = (s: Rootish) =>
  s.deliveryLocation.selectedAddress;
export default deliveryLocationSlice.reducer;
