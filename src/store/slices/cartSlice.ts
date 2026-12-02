import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

export type CartLineModifier = {
  _id: string;
  name: string;
  priceMinor: number;
};

/** A snapshot of the menu item at the time it was added (name, image, branch price). */
export type CartLine = {
  /** itemId + chosen modifiers: same dish with different extras = separate lines. */
  key: string;
  itemId: string;
  categoryId: string;
  name: string;
  imageUrl?: string;
  unitPriceMinor: number;
  modifiers: CartLineModifier[];
  quantity: number;
};

type CartState = {
  /** Prices are per branch, so a cart belongs to exactly one branch. */
  branchId: string | null;
  lines: CartLine[];
};

const initialState: CartState = { branchId: null, lines: [] };

export const MIN_QTY = 1;
export const MAX_QTY = 99;

const clamp = (q: number) =>
  Math.min(MAX_QTY, Math.max(MIN_QTY, Math.floor(q)));

export const cartLineKey = (itemId: string, modifierIds: string[]) =>
  `${itemId}|${[...modifierIds].sort().join(",")}`;

/** (item price + chosen modifiers) × quantity, in minor units. */
export const lineTotalMinor = (line: CartLine) =>
  (line.unitPriceMinor +
    line.modifiers.reduce((sum, m) => sum + m.priceMinor, 0)) *
  line.quantity;

type AddPayload = Omit<CartLine, "key" | "quantity"> & {
  branchId: string;
  quantity: number;
};

const cartSlice = createSlice({
  name: "cart",
  initialState,
  reducers: {
    addToCart(state, { payload }: PayloadAction<AddPayload>) {
      const { branchId, quantity, ...rest } = payload;

      if (!Array.isArray(state.lines)) state.lines = [];

      if (state.branchId && state.branchId !== branchId) state.lines = [];
      state.branchId = branchId;

      const key = cartLineKey(
        rest.itemId,
        rest.modifiers.map((m) => m._id),
      );
      const existing = state.lines.find((l) => l.key === key);
      if (state.branchId && state.branchId !== branchId) state.lines = [];
      state.branchId = branchId;

      if (existing) {
        existing.quantity = clamp(existing.quantity + quantity);
        // refresh the snapshot with the latest price
        existing.unitPriceMinor = rest.unitPriceMinor;
      } else {
        state.lines.push({ ...rest, key, quantity: clamp(quantity) });
      }
    },
    setLineQuantity(state, { payload }) {
      if (!Array.isArray(state.lines)) state.lines = [];
      const line = state.lines.find((l) => l.key === payload.key);
      if (line) line.quantity = clamp(payload.quantity);
    },
    removeLine(state, { payload }) {
      if (!Array.isArray(state.lines)) state.lines = [];
      state.lines = state.lines.filter((l) => l.key !== payload);
      if (state.lines.length === 0) state.branchId = null;
    },
    clearCart() {
      return initialState;
    },
  },
});

export const { addToCart, setLineQuantity, removeLine, clearCart } =
  cartSlice.actions;

type S = { cart: CartState };

export const selectCartLines = (s: S) =>
  Array.isArray(s.cart?.lines) ? s.cart.lines : [];
export const selectCartBranchId = (s: S) => s.cart.branchId;
export const selectCartCount = (s: S) =>
  selectCartLines(s).reduce((n, l) => n + l.quantity, 0);
export const selectCartSubtotalMinor = (s: S) =>
  selectCartLines(s).reduce((sum, l) => sum + lineTotalMinor(l), 0);

/** Fees come from the backend; anything not provided counts as 0. */
export const cartTotalMinor = (
  subtotalMinor: number,
  fees: {
    deliveryFeeMinor?: number;
    serviceFeeMinor?: number;
    discountMinor?: number;
  } = {},
) =>
  Math.max(
    0,
    subtotalMinor +
      (fees.deliveryFeeMinor ?? 0) +
      (fees.serviceFeeMinor ?? 0) -
      (fees.discountMinor ?? 0),
  );

export default cartSlice.reducer;
