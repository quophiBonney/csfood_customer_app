import { createSlice, PayloadAction } from "@reduxjs/toolkit";

type CartItem = {
  _id: string;
  name: string;
  price: number;
  image?: string;
  quantity: number;
  restaurantId: string;
};

type AddToCartPayload = {
  _id: string;
  name: string;
  price: number;
  image?: string;
  quantity: number;
  restaurantId: string;
};

type CartState = {
  items: CartItem[];
  totalAmount: number;
};

const initialState: CartState = {
  items: [],
  totalAmount: 0,
};

const calculateTotal = (items: CartItem[]) =>
  items.reduce((total, item) => total + item.price * item.quantity, 0);

const cartSlice = createSlice({
  name: "cart",
  initialState,
  reducers: {
    addToCart: (state, action: PayloadAction<AddToCartPayload>) => {
      const item = action.payload;

      const existing = state.items.find((i) => i._id === item._id);

      if (existing) {
        existing.quantity += item.quantity;
      } else {
        state.items.push({
          _id: item._id,
          name: item.name,
          price: item.price,
          image: item.image,
          quantity: item.quantity,
          restaurantId: item.restaurantId,
        });
      }

      state.totalAmount = calculateTotal(state.items);
    },

    removeFromCart: (state, action: PayloadAction<string>) => {
      state.items = state.items.filter((item) => item._id !== action.payload);
      state.totalAmount = calculateTotal(state.items);
    },

    increaseQty: (state, action: PayloadAction<string>) => {
      const item = state.items.find((i) => i._id === action.payload);

      if (item) item.quantity += 1;

      state.totalAmount = calculateTotal(state.items);
    },

    decreaseQty: (state, action: PayloadAction<string>) => {
      const item = state.items.find((i) => i._id === action.payload);

      if (item) {
        if (item.quantity > 1) {
          item.quantity -= 1;
        } else {
          state.items = state.items.filter((i) => i._id !== action.payload);
        }
      }

      state.totalAmount = calculateTotal(state.items);
    },

    clearCart: (state) => {
      state.items = [];
      state.totalAmount = 0;
    },
  },
});

export const {
  addToCart,
  removeFromCart,
  increaseQty,
  decreaseQty,
  clearCart,
} = cartSlice.actions;

export default cartSlice.reducer;
