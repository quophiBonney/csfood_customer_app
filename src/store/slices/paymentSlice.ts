import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { api } from "@/services/api";

/* ================= TYPES ================= */

export type PaymentMethod = "card" | "mobile_money" | "cash";

export type PaymentStatus =
  | "pending"
  | "processing"
  | "success"
  | "failed"
  | "refunded";

export type Payment = {
  _id: string;
  orderId: string;
  amount: number;
  method: PaymentMethod;
  status: PaymentStatus;
  transactionRef?: string;
  createdAt: string;
};

type PaymentState = {
  payments: Payment[];
  selectedPayment: Payment | null;
  loading: boolean;
  error: string | null;
};

/* ================= INITIAL STATE ================= */

const initialState: PaymentState = {
  payments: [],
  selectedPayment: null,
  loading: false,
  error: null,
};

/* ================= ASYNC THUNKS ================= */

/**
 * 🔥 INITIALIZE PAYMENT (Paystack / Flutterwave etc.)
 */
export const createPayment = createAsyncThunk<
  {
    payment: Payment;
    authorizationUrl?: string;
    reference?: string;
    alreadyPaid?: boolean;
  },
  {
    orderId: string;
    amount: number;
    method: PaymentMethod;
  },
  { rejectValue: string }
>("payment/createPayment", async (payload, { rejectWithValue }) => {
  try {
    const res = await api.post("/payments", payload);
    return res.data;
  } catch (error: any) {
    const msg =
      error?.response?.data?.message ||
      error?.response?.data?.error ||
      "Failed to make payment";
    return rejectWithValue(msg);
  }
});

/**
 * 🔥 VERIFY PAYMENT (after redirect / webhook)
 */
export const verifyPayment = createAsyncThunk<
  Payment,
  { reference: string },
  { rejectValue: string }
>("payment/verifyPayment", async ({ reference }, { rejectWithValue }) => {
  try {
    const res = await api.get(`/payments/verify/${reference}`);
    return res.data.payment;
  } catch (error: any) {
    const msg =
      error?.response?.data?.message ||
      error?.response?.data?.error ||
      "Payment verification failed";
    return rejectWithValue(msg);
  }
});

/**
 * 🔥 GET MY PAYMENTS
 */
export const getMyPayments = createAsyncThunk<
  Payment[],
  void,
  { rejectValue: string }
>("payment/getMyPayments", async (_, { rejectWithValue }) => {
  try {
    const res = await api.get("/payments/my-payments");
    return res.data;
  } catch (error: any) {
    const msg =
      error?.response?.data?.message ||
      error?.response?.data?.error ||
      "Failed to fetch payments";
    return rejectWithValue(msg);
  }
});

/**
 * 🔥 GET PAYMENT BY ID
 */
export const getPaymentById = createAsyncThunk<
  Payment,
  string,
  { rejectValue: string }
>("payment/getPaymentById", async (paymentId, { rejectWithValue }) => {
  try {
    const res = await api.get(`/payments/${paymentId}`);
    return res.data;
  } catch (error: any) {
    const msg =
      error?.response?.data?.message ||
      error?.response?.data?.error ||
      "Failed to fetch payment";
    return rejectWithValue(msg);
  }
});

/**
 * 🔥 REFUND PAYMENT (admin / merchant)
 */
export const refundPayment = createAsyncThunk<
  Payment,
  string,
  { rejectValue: string }
>("payment/refundPayment", async (paymentId, { rejectWithValue }) => {
  try {
    const res = await api.post(`/payments/${paymentId}/refund`);
    return res.data;
  } catch (error: any) {
    const msg =
      error?.response?.data?.message ||
      error?.response?.data?.error ||
      "Refund failed";
    return rejectWithValue(msg);
  }
});

/* ================= SLICE ================= */

const paymentSlice = createSlice({
  name: "payment",
  initialState,
  reducers: {
    clearPaymentError: (state) => {
      state.error = null;
    },
    clearSelectedPayment: (state) => {
      state.selectedPayment = null;
    },
  },
  extraReducers: (builder) => {
    builder

      /* ===== INITIALIZE PAYMENT ===== */
      .addCase(createPayment.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(createPayment.fulfilled, (state, action) => {
        state.loading = false;

        const { payment } = action.payload;

        state.payments.unshift(payment);
        state.selectedPayment = payment;
      })
      .addCase(createPayment.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Payment init failed";
      })

      /* ===== VERIFY PAYMENT ===== */
      .addCase(verifyPayment.pending, (state) => {
        state.loading = true;
      })
      .addCase(verifyPayment.fulfilled, (state, action) => {
        state.loading = false;

        const updated = action.payload;

        state.payments = state.payments.map((p) =>
          p._id === updated._id ? updated : p,
        );

        state.selectedPayment = updated;
      })
      .addCase(verifyPayment.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Payment verification failed";
      })

      /* ===== GET MY PAYMENTS ===== */
      .addCase(getMyPayments.pending, (state) => {
        state.loading = true;
      })
      .addCase(getMyPayments.fulfilled, (state, action) => {
        state.loading = false;
        state.payments = action.payload;
      })
      .addCase(getMyPayments.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Failed to fetch payments";
      })

      /* ===== GET PAYMENT BY ID ===== */
      .addCase(getPaymentById.fulfilled, (state, action) => {
        state.selectedPayment = action.payload;
      })

      /* ===== REFUND ===== */
      .addCase(refundPayment.fulfilled, (state, action) => {
        const updated = action.payload;

        state.payments = state.payments.map((p) =>
          p._id === updated._id ? updated : p,
        );

        state.selectedPayment = updated;
      });
  },
});

/* ================= EXPORTS ================= */

export const { clearPaymentError, clearSelectedPayment } = paymentSlice.actions;

export default paymentSlice.reducer;
