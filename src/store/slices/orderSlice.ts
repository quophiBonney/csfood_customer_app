import { createSlice, createAsyncThunk, PayloadAction } from "@reduxjs/toolkit";
import { api } from "@/services/api";
import type { RootState } from "@/store";

export type OrderItem = {
  _id: string;
  name: string;
  price: number;
  quantity: number;
};

export type BranchSnapshot = {
  _id: string;
  name: string;
  city?: string;
  address?: string;
  phone?: string;
};

export type DeliveryLocation = {
  address?: string;
  latitude?: number;
  longitude?: number;
};

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "preparing"
  | "ready"
  | "picked_up"
  | "on_the_way"
  | "delivered"
  | "cancelled";

export type Order = {
  _id: string;
  userId: string;
  items: OrderItem[];
  totalAmount: number;
  status: OrderStatus;
  branch?: string | BranchSnapshot;
  courierId?: string | null;
  deliveryAddress: string;
  deliveryLocation?: DeliveryLocation;
  createdAt: string;
  updatedAt?: string;
};

type CreateOrderPayload = {
  items: OrderItem[];
  totalAmount: number;
  branchId: string;
  deliveryAddress?: string;
  deliveryLocation?: DeliveryLocation;
};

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

const extractOrderList = (data: unknown): Order[] => {
  if (Array.isArray(data)) return data as Order[];

  if (data && typeof data === "object") {
    const maybeData = data as { orders?: Order[]; data?: Order[] };
    if (Array.isArray(maybeData.orders)) return maybeData.orders;
    if (Array.isArray(maybeData.data)) return maybeData.data;
  }

  return [];
};

const extractOrder = (data: unknown): Order => {
  if (data && typeof data === "object") {
    const maybeData = data as { order?: Order; data?: Order };
    if (maybeData.order) return maybeData.order;
    if (maybeData.data) return maybeData.data;
  }

  return data as Order;
};

export const createOrder = createAsyncThunk<
  Order,
  CreateOrderPayload,
  { rejectValue: string }
>("order/createOrder", async (payload, { rejectWithValue }) => {
  try {
    const finalPayload = {
      ...payload,
      deliveryAddress:
        payload.deliveryAddress ||
        payload.deliveryLocation?.address ||
        "Unknown location",
    };

    const res = await api.post("/orders", finalPayload);
    return extractOrder(res.data);
  } catch (error: any) {
    const msg =
      error?.response?.data?.message ||
      error?.response?.data?.error ||
      error?.message ||
      "Failed to create order";
    return rejectWithValue(msg);
  }
});

export const getMyOrders = createAsyncThunk<
  Order[],
  void,
  { state: RootState; rejectValue: string }
>("order/getMyOrders", async (_, { getState, rejectWithValue }) => {
  try {
    const state = getState();
    const token = state.auth.token;

    if (!token) {
      return rejectWithValue("You are not authenticated");
    }

    const res = await api.get("/orders/my-orders", {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    return extractOrderList(res.data);
  } catch (error: any) {
    const msg =
      error?.response?.data?.message ||
      error?.response?.data?.error ||
      error?.message ||
      "Failed to fetch orders";
    return rejectWithValue(msg);
  }
});

export const getTrackingOrder = createAsyncThunk<
  Order,
  string,
  { rejectValue: string }
>("order/getTrackingOrder", async (orderId, { rejectWithValue }) => {
  try {
    const res = await api.get(`/orders/${orderId}`);
    return extractOrder(res.data);
  } catch (error: any) {
    const msg =
      error?.response?.data?.message ||
      error?.response?.data?.error ||
      error?.message ||
      "Failed to fetch tracking order";
    return rejectWithValue(msg);
  }
});

export const updateOrderStatus = createAsyncThunk<
  Order,
  { orderId: string; status: OrderStatus },
  { rejectValue: string }
>(
  "order/updateOrderStatus",
  async ({ orderId, status }, { rejectWithValue }) => {
    try {
      const res = await api.patch(`/orders/${orderId}/status`, { status });
      return extractOrder(res.data);
    } catch (error: any) {
      const msg =
        error?.response?.data?.message ||
        error?.response?.data?.error ||
        error?.message ||
        "Failed to update order status";
      return rejectWithValue(msg);
    }
  },
);

export const assignCourier = createAsyncThunk<
  Order,
  { orderId: string; courierId: string },
  { rejectValue: string }
>(
  "order/assignCourier",
  async ({ orderId, courierId }, { rejectWithValue }) => {
    try {
      const res = await api.patch(`/orders/${orderId}/assign`, { courierId });
      return extractOrder(res.data);
    } catch (error: any) {
      const msg =
        error?.response?.data?.message ||
        error?.response?.data?.error ||
        error?.message ||
        "Failed to assign courier";
      return rejectWithValue(msg);
    }
  },
);

const upsertOrder = (orders: Order[], updated: Order) => {
  const index = orders.findIndex((order) => order._id === updated._id);
  if (index === -1) return [updated, ...orders];

  const next = [...orders];
  next[index] = updated;
  return next;
};

const orderSlice = createSlice({
  name: "order",
  initialState,
  reducers: {
    clearSelectedOrder: (state) => {
      state.selectedOrder = null;
    },
    setSelectedOrder: (state, action: PayloadAction<Order | null>) => {
      state.selectedOrder = action.payload;
    },
    clearTrackingOrder: (state) => {
      state.trackingOrder = null;
    },
  },
  extraReducers: (builder) => {
    builder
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
        state.error = action.payload ?? "Create order failed";
      })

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
        state.error = action.payload ?? "Fetch orders failed";
      })

      .addCase(getTrackingOrder.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(getTrackingOrder.fulfilled, (state, action) => {
        state.loading = false;
        state.trackingOrder = action.payload;
      })
      .addCase(getTrackingOrder.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload ?? "Fetch tracking order failed";
      })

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

      .addCase(assignCourier.fulfilled, (state, action) => {
        const updated = action.payload;
        state.orders = upsertOrder(state.orders, updated);

        if (state.selectedOrder?._id === updated._id) {
          state.selectedOrder = updated;
        }

        if (state.trackingOrder?._id === updated._id) {
          state.trackingOrder = updated;
        }
      });
  },
});

export const { clearSelectedOrder, setSelectedOrder, clearTrackingOrder } =
  orderSlice.actions;

export default orderSlice.reducer;
