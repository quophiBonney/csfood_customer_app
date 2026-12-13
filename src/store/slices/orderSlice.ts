// store/slices/orderSlice.ts
import { api } from "@/services/api";
import type { RootState } from "@/store";
import { createAsyncThunk, createSlice, PayloadAction } from "@reduxjs/toolkit";

export type OrderItemInput = {
  menuItemId: string;
  quantity: number;
  modifierIds?: string[];
  notes?: string;
};

export type OrderDeliveryType = "pickup" | "delivery" | "dine_in";

export type CreateOrderPayload = {
  branchId: string;
  items: OrderItemInput[];
  deliveryType: OrderDeliveryType;

  // Delivery-only fields (required by superRefine when type === "delivery")
  address?: string;
  location?: { type?: "Point"; coordinates: [number, number] };
  deliveryFeeMinor?: number;
  receiptEmail?: string;

  // Recipient / customer
  recipientName?: string;
  recipientPhone?: string;
  customerNote?: string;
  customerId?: string;

  // Idempotency + payment
  idempotencyKey?: string;
  paymentMethod?: "paystack" | "cash" | "loyalty_card";
  paystackReference?: string;

  // Promotions / loyalty
  promotionCode?: string;
  loyaltyCardNumber?: string;
  loyaltyPointsToRedeem?: number;

  // Biometric
  biometricNonce?: string;
  biometricSignature?: string;
};

/* ═══════════════════════════════════════════════════════════════
 * RESPONSE types — mirror the Order document returned by the API.
 * ═══════════════════════════════════════════════════════════════ */

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "preparing"
  | "ready"
  | "picked_up"
  | "out_for_delivery"
  | "on_the_way"
  | "delivered"
  | "cancelled"
  // Allow any additional statuses the backend state machine defines
  // without breaking TypeScript. Autocomplete still works for the
  // named ones above.
  | (string & {});

export type OrderPricing = {
  subtotalMinor?: number;
  deliveryFeeMinor?: number;
  discountMinor?: number;
  serviceFeeMinor?: number;
  tipMinor?: number;
  totalMinor?: number;
  currency?: string;
};

export type OrderPayment = {
  method?: "paystack" | "cash" | "loyalty_card";
  status?: "pending_payment" | "paid" | "failed" | "refunded";
  reference?: string;
  paidAt?: string;
};

export type OrderItemModifier = {
  _id: string;
  name: string;
  priceMinor: number;
};

export type OrderItem = {
  menuItemId: string;
  name?: string;
  imageUrl?: string;
  quantity: number;
  unitPriceMinor?: number;
  modifiers?: OrderItemModifier[];
  notes?: string;
};

export type BranchSnapshot = {
  _id: string;
  name?: string;
  city?: string;
  address?: string;
  phone?: string;
};

export type DeliveryLocation = {
  type?: "Point";
  coordinates?: [number, number];
};

/**
 * The Order document as returned by the API.
 *
 * Legacy fields (`totalAmount`, `deliveryAddress`, `deliveryLocation`,
 * `userId`, `branch`) are kept **optional** so screens built against
 * the old shape keep compiling. Use the helper selectors below to
 * read them in a single place.
 */
export type Order = {
  _id: string;
  orderNumber: string;
  status: OrderStatus;

  branchId?: string;
  branch?: string | BranchSnapshot;

  customerId?: string;
  userId?: string;

  deliveryType?: OrderDeliveryType;
  address?: string;
  location?: DeliveryLocation;

  pricing?: OrderPricing;
  payment?: OrderPayment;
  items?: OrderItem[];

  courierId?: string | null;
  notes?: string;

  createdAt?: string;
  updatedAt?: string;

  /* ── Legacy fields — prefer the helpers below ── */
  totalAmount?: number;
  deliveryAddress?: string;
  deliveryLocation?: {
    address?: string;
    latitude?: number;
    longitude?: number;
  };

  // Unknown extra fields are tolerated
  [key: string]: unknown;
};

/* ═══════════════════════════════════════════════════════════════
 * Error shape (structured so routes can show Zod issues)
 * ═══════════════════════════════════════════════════════════════ */

export type OrderReject = {
  code: string;
  message: string;
  issues?: unknown;
};

function rejection(err: any): OrderReject {
  const res = err?.response;
  const body = res?.data;
  const e = body?.error ?? body ?? {};

  // Zod issues usually arrive as `error.issues`, `error.details`,
  // or (legacy) `error.errors`.
  const issues = e?.issues ?? e?.details ?? e?.errors;

  return {
    code: String(e?.code ?? res?.status ?? "NETWORK_ERROR"),
    message: String(e?.message ?? err?.message ?? "Request failed"),
    issues,
  };
}

function unwrap<T>(body: unknown): T {
  if (body && typeof body === "object" && "data" in (body as any)) {
    return (body as any).data as T;
  }
  return body as T;
}

/* ═══════════════════════════════════════════════════════════════
 * Normalisers — the API may return `{ data: order }`,
 * `{ order }`, or the raw document. Handle all three.
 * ═══════════════════════════════════════════════════════════════ */

function normaliseOrder(raw: any): Order {
  if (!raw || typeof raw !== "object") {
    return raw as Order;
  }

  // Some endpoints wrap as { order: {...} }
  const o = raw.order && typeof raw.order === "object" ? raw.order : raw;

  // Best-effort legacy aliasing so downstream code that reads
  // `order.totalAmount` or `order.deliveryAddress` still works.
  const totalMinor = o?.pricing?.totalMinor;
  const totalAmount =
    typeof o?.totalAmount === "number"
      ? o.totalAmount
      : typeof totalMinor === "number"
        ? totalMinor / 100
        : undefined;

  const location: DeliveryLocation | undefined = o?.location;
  const deliveryAddress = o?.address ?? o?.deliveryAddress;

  return {
    ...o,
    // Legacy compat
    totalAmount,
    deliveryAddress,
    // Old consumer code reads order.userId — mirror customerId
    userId: o?.userId ?? o?.customerId,
    // Old code reads order.branch as a string or object — branchId works
    branch: o?.branch ?? o?.branchId,
    items: Array.isArray(o?.items) ? o.items : [],
  } as Order;
}

function normaliseOrderList(raw: unknown): Order[] {
  const data = unwrap<unknown>(raw);
  if (Array.isArray(data)) return data.map(normaliseOrder);

  if (data && typeof data === "object") {
    const d = data as any;
    if (Array.isArray(d.orders)) return d.orders.map(normaliseOrder);
    if (Array.isArray(d.data)) return d.data.map(normaliseOrder);
  }
  return [];
}

/* ═══════════════════════════════════════════════════════════════
 * Thunks
 * ═══════════════════════════════════════════════════════════════ */

/**
 * POST /orders
 *
 * The payload is sent verbatim. Any aliasing/backwards compat is
 * handled by `normaliseOrder` on the response, NOT by mutating the
 * request body — `.strict()` on the server rejects unrecognised keys.
 */
export const createOrder = createAsyncThunk<
  Order,
  CreateOrderPayload,
  { rejectValue: OrderReject }
>("order/createOrder", async (payload, { rejectWithValue }) => {
  try {
    const res = await api.post("/orders", payload);
    return normaliseOrder(unwrap<any>(res.data));
  } catch (err) {
    return rejectWithValue(rejection(err));
  }
});

/**
 * GET /orders/my-orders
 *
 * The backend already authenticates via the token attached by the
 * `api` client — don't send `Authorization` manually.
 */
export const getMyOrders = createAsyncThunk<
  Order[],
  void,
  { state: RootState; rejectValue: OrderReject }
>("order/getMyOrders", async (_, { getState, rejectWithValue }) => {
  try {
    const token = getState().auth.token;
    if (!token) {
      return rejectWithValue({
        code: "UNAUTHENTICATED",
        message: "You are not authenticated",
      });
    }
    const res = await api.get("/orders/mine");
    return normaliseOrderList(res.data);
  } catch (err) {
    return rejectWithValue(rejection(err));
  }
});

/**
 * GET /orders/:id — used by tracking and order-detail screens.
 */
export const getTrackingOrder = createAsyncThunk<
  Order,
  string,
  { rejectValue: OrderReject }
>("order/getTrackingOrder", async (orderId, { rejectWithValue }) => {
  try {
    const res = await api.get(`/orders/${encodeURIComponent(orderId)}`);
    return normaliseOrder(unwrap<any>(res.data));
  } catch (err) {
    return rejectWithValue(rejection(err));
  }
});

/**
 * PATCH /orders/:id/status — staff/admin only.
 */
export const updateOrderStatus = createAsyncThunk<
  Order,
  { orderId: string; status: OrderStatus },
  { rejectValue: OrderReject }
>(
  "order/updateOrderStatus",
  async ({ orderId, status }, { rejectWithValue }) => {
    try {
      const res = await api.patch(
        `/orders/${encodeURIComponent(orderId)}/status`,
        { status },
      );
      return normaliseOrder(unwrap<any>(res.data));
    } catch (err) {
      return rejectWithValue(rejection(err));
    }
  },
);

/**
 * PATCH /orders/:id/assign — assign a courier to a delivery.
 */
export const assignCourier = createAsyncThunk<
  Order,
  { orderId: string; courierId: string },
  { rejectValue: OrderReject }
>(
  "order/assignCourier",
  async ({ orderId, courierId }, { rejectWithValue }) => {
    try {
      const res = await api.patch(
        `/orders/${encodeURIComponent(orderId)}/assign`,
        { courierId },
      );
      return normaliseOrder(unwrap<any>(res.data));
    } catch (err) {
      return rejectWithValue(rejection(err));
    }
  },
);

/* ═══════════════════════════════════════════════════════════════
 * Slice
 * ═══════════════════════════════════════════════════════════════ */

type OrderState = {
  orders: Order[];
  selectedOrder: Order | null;
  trackingOrder: Order | null;
  loading: boolean;
  error: string | null;
};

const initialState: OrderState = {
  orders: [],
  selectedOrder: null,
  trackingOrder: null,
  loading: false,
  error: null,
};

const upsertOrder = (orders: Order[], updated: Order): Order[] => {
  const idx = orders.findIndex((o) => o._id === updated._id);
  if (idx === -1) return [updated, ...orders];
  const next = [...orders];
  next[idx] = updated;
  return next;
};

const orderSlice = createSlice({
  name: "order",
  initialState,
  reducers: {
    clearSelectedOrder(state) {
      state.selectedOrder = null;
    },
    setSelectedOrder(state, action: PayloadAction<Order | null>) {
      state.selectedOrder = action.payload;
    },
    clearTrackingOrder(state) {
      state.trackingOrder = null;
    },
    clearOrderError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      /* ── createOrder ─────────────────────────────────────── */
      .addCase(createOrder.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(createOrder.fulfilled, (state, action) => {
        state.loading = false;
        state.orders = upsertOrder(state.orders, action.payload);
        state.selectedOrder = action.payload;
      })
      .addCase(createOrder.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload?.message ?? "Create order failed";
      })

      /* ── getMyOrders ─────────────────────────────────────── */
      .addCase(getMyOrders.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(getMyOrders.fulfilled, (state, action) => {
        state.loading = false;
        state.orders = action.payload;
      })
      .addCase(getMyOrders.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload?.message ?? "Fetch orders failed";
      })

      /* ── getTrackingOrder ────────────────────────────────── */
      .addCase(getTrackingOrder.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(getTrackingOrder.fulfilled, (state, action) => {
        state.loading = false;
        state.trackingOrder = action.payload;
        // Keep the list + selected order in sync if this order is
        // already known.
        state.orders = upsertOrder(state.orders, action.payload);
        if (state.selectedOrder?._id === action.payload._id) {
          state.selectedOrder = action.payload;
        }
      })
      .addCase(getTrackingOrder.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload?.message ?? "Fetch tracking order failed";
      })

      /* ── updateOrderStatus ───────────────────────────────── */
      .addCase(updateOrderStatus.fulfilled, (state, action) => {
        const updated = action.payload;
        state.orders = upsertOrder(state.orders, updated);
        if (state.selectedOrder?._id === updated._id) {
          state.selectedOrder = updated;
        }
        if (state.trackingOrder?._id === updated._id) {
          state.trackingOrder = updated;
        }
      })
      .addCase(updateOrderStatus.rejected, (state, action) => {
        state.error = action.payload?.message ?? "Failed to update status";
      })

      /* ── assignCourier ───────────────────────────────────── */
      .addCase(assignCourier.fulfilled, (state, action) => {
        const updated = action.payload;
        state.orders = upsertOrder(state.orders, updated);
        if (state.selectedOrder?._id === updated._id) {
          state.selectedOrder = updated;
        }
        if (state.trackingOrder?._id === updated._id) {
          state.trackingOrder = updated;
        }
      })
      .addCase(assignCourier.rejected, (state, action) => {
        state.error = action.payload?.message ?? "Failed to assign courier";
      });
  },
});

export const {
  clearSelectedOrder,
  setSelectedOrder,
  clearTrackingOrder,
  clearOrderError,
} = orderSlice.actions;

export default orderSlice.reducer;

/* ═══════════════════════════════════════════════════════════════
 * Selectors
 * ═══════════════════════════════════════════════════════════════ */

type S = { order: OrderState };

export const selectOrders = (s: S) => s.order.orders;
export const selectOrdersLoading = (s: S) => s.order.loading;
export const selectOrdersError = (s: S) => s.order.error;
export const selectSelectedOrder = (s: S) => s.order.selectedOrder;
export const selectTrackingOrder = (s: S) => s.order.trackingOrder;

export const selectOrderById = (s: S, id: string) =>
  s.order.orders.find((o) => o._id === id) ?? null;

/* ═══════════════════════════════════════════════════════════════
 * Helpers — read legacy-friendly values from the new document
 * ═══════════════════════════════════════════════════════════════ */

/** Total in **major** units (e.g. 42.50). Works with old and new shapes. */
export const orderTotalAmount = (order: Order | null | undefined): number => {
  if (!order) return 0;
  if (typeof order.totalAmount === "number") return order.totalAmount;
  const minor = order.pricing?.totalMinor;
  return typeof minor === "number" ? minor / 100 : 0;
};

/** Total in **minor** units (e.g. 4250). Returns 0 when unknown. */
export const orderTotalMinor = (order: Order | null | undefined): number => {
  if (!order) return 0;
  const minor = order.pricing?.totalMinor;
  if (typeof minor === "number") return minor;
  if (typeof order.totalAmount === "number") {
    return Math.round(order.totalAmount * 100);
  }
  return 0;
};

/** Human-readable address. */
export const orderAddress = (order: Order | null | undefined): string => {
  if (!order) return "";
  return (
    order.address ??
    order.deliveryAddress ??
    order.deliveryLocation?.address ??
    ""
  );
};

/** GeoJSON [lng, lat] coordinates, if present. */
export const orderCoordinates = (
  order: Order | null | undefined,
): [number, number] | null => {
  if (!order) return null;
  const coords = order.location?.coordinates;
  if (Array.isArray(coords) && coords.length === 2) {
    return [Number(coords[0]), Number(coords[1])];
  }
  const legacy = order.deliveryLocation;
  if (
    legacy &&
    typeof legacy.latitude === "number" &&
    typeof legacy.longitude === "number"
  ) {
    return [legacy.longitude, legacy.latitude];
  }
  return null;
};

/** Item count (sum of quantities). */
export const orderItemCount = (order: Order | null | undefined): number => {
  if (!order || !Array.isArray(order.items)) return 0;
  return order.items.reduce((sum, i) => sum + (i.quantity ?? 0), 0);
};

/** Branch name string (works whether `branch` is an id or an object). */
export const orderBranchName = (order: Order | null | undefined): string => {
  if (!order) return "";
  const b = order.branch;
  if (b && typeof b === "object") return b.name ?? "";
  return "";
};

/** True if the payment has been confirmed. */
export const orderIsPaid = (order: Order | null | undefined): boolean =>
  order?.payment?.status === "paid";
