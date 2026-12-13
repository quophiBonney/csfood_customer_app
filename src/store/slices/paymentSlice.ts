import { api } from "@/services/api";
import {
  createAsyncThunk,
  createSelector,
  createSlice,
} from "@reduxjs/toolkit";

const BASE = "/payments";

const ENDPOINTS = {
  list: BASE,
  initialize: `${BASE}/initialize`,
  verify: `${BASE}/verify`,
} as const;

/* ────────────────────────────────────────────────────────────────
 * Types — mirror the backend responses
 * ──────────────────────────────────────────────────────────────── */

export type LoadStatus = "idle" | "loading" | "succeeded" | "failed";

export type PaymentPurpose =
  | "order_payment"
  | "loyalty_application"
  | "wallet_topup"
  | "subscription"
  | "refund"
  | "adjustment";

export type PaymentProvider = "paystack" | "cash" | "loyalty_card" | "transfer";

export type PaymentStatus =
  | "pending"
  | "paid"
  | "failed"
  | "abandoned"
  | "refunded"
  | "partially_refunded";

/** GET /payments → PaymentTransaction */
export type PaymentTransaction = {
  _id: string;
  orderId: string | null;
  customerId: string;
  branchId: string | null;
  purpose: PaymentPurpose;
  provider: PaymentProvider;
  reference: string;
  providerTransactionId: string | null;
  amountMinor: number;
  currency: string;
  status: PaymentStatus;
  channel: string | null;
  paidAt: string | null;
  failedReason: string | null;
  authorizationUrl: string | null;
  refundedMinor: number;
  providerMetadata: Record<string, unknown> | null;
  createdAt: string | null;
  updatedAt: string | null;
};

/** POST /payments/initialize → what the controller returns. */
export type PaymentCheckout = {
  reference: string;
  authorizationUrl: string;
  amountMinor: number;
  currency: string;
};

/** Snapshot of the related Order returned from `/verify` for order payments. */
export type PaymentOrderSnapshot = {
  _id: string;
  orderNumber: string;
  status: string;
  customerId?: string;
  branchId?: string;
  payment?: {
    status?: string;
    reference?: string;
  };
  pricing?: {
    totalMinor?: number;
    currency?: string;
  };
};

/** Snapshot of the newly-issued loyalty card, returned for loyalty applications. */
export type LoyaltyCardSnapshot = {
  _id: string;
  cardNumberMasked: string;
  cardholderName: string;
  tierSnapshot: {
    displayName: string;
    registrationFeeMinor: number;
    discountPercent: number;
    design?: Record<string, unknown>;
    validityMonths: number;
  };
  expiresAt: string | null;
  status: string;
  hasDevice: boolean;
};

/**
 * GET /payments/verify → discriminated by purpose.
 *
 * - order_payment: the backend returns `{ status, order, alreadyPaid? }`
 *   (no reference / purpose fields — we inject them here).
 * - loyalty_application: the backend returns `{ reference, purpose,
 *   status, applicationId?, cardSnapshot?, alreadyPaid? }`.
 */
export type PaymentVerification =
  | {
      kind: "order_payment";
      status: "paid" | "failed";
      alreadyPaid: boolean;
      reference: string;
      orderId: string | null;
      order: PaymentOrderSnapshot | null;
    }
  | {
      kind: "loyalty_application";
      status: "paid" | "failed";
      alreadyPaid: boolean;
      reference: string;
      applicationId: string | null;
      cardSnapshot: LoyaltyCardSnapshot | null;
    };

/** Query accepted by listPaymentsQuerySchema (all optional, strict). */
export type PaymentListFilters = {
  status?: PaymentStatus;
  orderId?: string;
  customerId?: string;
  branchId?: string;
  search?: string;
  /** ISO-8601 date. Zod on the server coerces to a Date. */
  from?: string;
  /** ISO-8601 date. Zod on the server coerces to a Date. */
  to?: string;
  /** 1-based page number. */
  page?: number;
  /** 1..100, backend default is 20. */
  limit?: number;
};

export type PaymentListQuery = PaymentListFilters & {
  /** Discard any previously applied filters before applying new ones. */
  resetFilters?: boolean;
};

export type PaymentState = {
  /* ── List ─────────────────────────────────────────────── */
  payments: PaymentTransaction[];
  paymentsTotal: number;
  paymentsPage: number;
  paymentsLimit: number;
  paymentsStatus: LoadStatus;
  paymentsError: string | null;
  /** Filters that produced the current page of results. */
  filters: PaymentListFilters;

  /* ── Initialize ───────────────────────────────────────── */
  checkout: PaymentCheckout | null;
  initStatus: LoadStatus;
  initError: string | null;

  /* ── Verify ───────────────────────────────────────────── */
  verification: PaymentVerification | null;
  verifyStatus: LoadStatus;
  verifyError: string | null;
  /** The reference currently being verified (or last verified). */
  verifyReference: string | null;
};

type PaymentRootState = { payments: PaymentState };

const initialState: PaymentState = {
  payments: [],
  paymentsTotal: 0,
  paymentsPage: 1,
  paymentsLimit: 20,
  paymentsStatus: "idle",
  paymentsError: null,
  filters: {},

  checkout: null,
  initStatus: "idle",
  initError: null,

  verification: null,
  verifyStatus: "idle",
  verifyError: null,
  verifyReference: null,
};

/* ────────────────────────────────────────────────────────────────
 * Normalisers
 * ──────────────────────────────────────────────────────────────── */

function errorMessage(err: any, fallback: string): string {
  const body = err?.response?.data;
  const e = body?.error ?? body;
  if (typeof e === "string") return e;
  return e?.message ?? err?.message ?? fallback;
}

const normalizeTransaction = (t: any): PaymentTransaction => ({
  _id: String(t._id),
  orderId: t.orderId ? String(t.orderId) : null,
  customerId: String(t.customerId?._id ?? t.customerId ?? ""),
  branchId: t.branchId ? String(t.branchId?._id ?? t.branchId) : null,
  purpose: (t.purpose ?? "order_payment") as PaymentPurpose,
  provider: (t.provider ?? "paystack") as PaymentProvider,
  reference: t.reference ?? "",
  providerTransactionId: t.providerTransactionId ?? null,
  amountMinor: t.amountMinor ?? 0,
  currency: t.currency ?? "GHS",
  status: (t.status ?? "pending") as PaymentStatus,
  channel: t.channel ?? null,
  paidAt: t.paidAt ?? null,
  failedReason: t.failedReason ?? null,
  authorizationUrl: t.authorizationUrl ?? null,
  refundedMinor: t.refundedMinor ?? 0,
  providerMetadata: t.providerMetadata ?? null,
  createdAt: t.createdAt ?? null,
  updatedAt: t.updatedAt ?? null,
});

const normalizeCheckout = (c: any): PaymentCheckout => ({
  reference: c.reference ?? "",
  authorizationUrl: c.authorizationUrl ?? "",
  amountMinor: c.amountMinor ?? 0,
  currency: c.currency ?? "GHS",
});

const normalizeOrderSnapshot = (o: any): PaymentOrderSnapshot => ({
  _id: String(o._id),
  orderNumber: o.orderNumber ?? "",
  status: o.status ?? "",
  customerId: o.customerId ? String(o.customerId) : undefined,
  branchId: o.branchId ? String(o.branchId) : undefined,
  payment: o.payment
    ? {
        status: o.payment.status,
        reference: o.payment.reference,
      }
    : undefined,
  pricing: o.pricing
    ? {
        totalMinor: o.pricing.totalMinor,
        currency: o.pricing.currency,
      }
    : undefined,
});

const normalizeCardSnapshot = (c: any): LoyaltyCardSnapshot => ({
  _id: String(c._id),
  cardNumberMasked: c.cardNumberMasked ?? "",
  cardholderName: c.cardholderName ?? "",
  tierSnapshot: {
    displayName: c.tierSnapshot?.displayName ?? "",
    registrationFeeMinor: c.tierSnapshot?.registrationFeeMinor ?? 0,
    discountPercent: c.tierSnapshot?.discountPercent ?? 0,
    design: c.tierSnapshot?.design,
    validityMonths: c.tierSnapshot?.validityMonths ?? 0,
  },
  expiresAt: c.expiresAt ?? null,
  status: c.status ?? "active",
  hasDevice: Boolean(c.hasDevice),
});

const normalizeVerification = (
  fallbackReference: string,
  raw: any,
): PaymentVerification => {
  const isLoyalty =
    raw?.purpose === "loyalty_application" || Boolean(raw?.applicationId);

  if (isLoyalty) {
    return {
      kind: "loyalty_application",
      status: raw?.status === "failed" ? "failed" : "paid",
      alreadyPaid: Boolean(raw?.alreadyPaid),
      reference: raw?.reference ?? fallbackReference,
      applicationId: raw?.applicationId ? String(raw.applicationId) : null,
      cardSnapshot: raw?.cardSnapshot
        ? normalizeCardSnapshot(raw.cardSnapshot)
        : null,
    };
  }

  return {
    kind: "order_payment",
    status: raw?.status === "failed" ? "failed" : "paid",
    alreadyPaid: Boolean(raw?.alreadyPaid),
    reference: fallbackReference,
    orderId: raw?.order?._id ? String(raw.order._id) : null,
    order: raw?.order ? normalizeOrderSnapshot(raw.order) : null,
  };
};

/* ────────────────────────────────────────────────────────────────
 * Thunks
 * ──────────────────────────────────────────────────────────────── */

/**
 * GET /payments — requires `payments.read` permission server-side.
 *
 * Usage:
 *   dispatch(fetchPayments());                     // refresh current filters
 *   dispatch(fetchPayments({ status: "paid" }));   // merge a new filter
 *   dispatch(fetchPayments({ page: 2 }));          // paginate
 *   dispatch(fetchPayments({ resetFilters: true }));// clear & reload
 */
export const fetchPayments = createAsyncThunk<
  {
    payments: PaymentTransaction[];
    total: number;
    page: number;
    limit: number;
    filters: PaymentListFilters;
  },
  PaymentListQuery | void,
  { state: PaymentRootState; rejectValue: string }
>(
  "payments/list",
  async (arg, { getState, rejectWithValue }) => {
    const s = getState().payments;
    const { resetFilters, ...newFilters } = (arg ?? {}) as PaymentListQuery;
    const base = resetFilters ? {} : s.filters;
    const merged: PaymentListFilters = { ...base, ...newFilters };

    const params: Record<string, string | number> = {};
    if (merged.status) params.status = merged.status;
    if (merged.orderId) params.orderId = merged.orderId;
    if (merged.customerId) params.customerId = merged.customerId;
    if (merged.branchId) params.branchId = merged.branchId;
    if (merged.search) params.search = merged.search;
    if (merged.from) params.from = merged.from;
    if (merged.to) params.to = merged.to;
    if (merged.page) params.page = merged.page;
    if (merged.limit) params.limit = merged.limit;

    try {
      const res = await api.get(ENDPOINTS.list, { params });
      const payload = res.data?.data ?? res.data;
      const list = payload?.payments;
      return {
        payments: (Array.isArray(list) ? list : []).map(normalizeTransaction),
        total: payload?.total ?? 0,
        page: payload?.page ?? merged.page ?? 1,
        limit: payload?.limit ?? merged.limit ?? 20,
        filters: merged,
      };
    } catch (err) {
      return rejectWithValue(errorMessage(err, "Failed to load payments"));
    }
  },
  {
    // Prevent overlapping paginated requests — the reducer only has
    // room for one page at a time.
    condition: (_, { getState }) =>
      getState().payments.paymentsStatus !== "loading",
  },
);

/**
 * POST /payments/initialize — creates a PaymentTransaction and returns
 * a Paystack `authorizationUrl` the client should open.
 *
 * Flow: initialize → open URL → user returns → GET /verify.
 *
 * Double taps are ignored while a request is in flight, matching the
 * loyalty slice's `startApplication` convention.
 */
export const initializePayment = createAsyncThunk<
  PaymentCheckout,
  { orderId: string; callbackUrl?: string },
  { state: PaymentRootState; rejectValue: string }
>(
  "payments/initialize",
  async ({ orderId, callbackUrl }, { rejectWithValue }) => {
    if (!orderId) return rejectWithValue("Order id is required.");
    try {
      const res = await api.post(ENDPOINTS.initialize, {
        orderId,
        ...(callbackUrl ? { callbackUrl } : {}),
      });
      return normalizeCheckout(res.data?.data ?? res.data);
    } catch (err) {
      return rejectWithValue(errorMessage(err, "Could not start the payment"));
    }
  },
  {
    condition: (_, { getState }) =>
      getState().payments.initStatus !== "loading",
  },
);

/**
 * GET /payments/verify — idempotent. Call this after the user returns
 * from Paystack with the reference.
 *
 * The response is a discriminated union. Consumers should narrow on
 * `verification.kind`:
 *
 *   - "order_payment": use `verification.order` to refresh the order view.
 *     The backend's `applyConfirmedPayment` already updated the Order
 *     document, so refetching from `/orders/:id` is safe.
 *   - "loyalty_application": use `verification.cardSnapshot` directly, or
 *     dispatch `loyalty/fetchMyCard` + `loyalty/fetchMyAccount` to refresh
 *     the loyalty slice.
 */
export const verifyPayment = createAsyncThunk<
  PaymentVerification,
  { reference: string },
  { state: PaymentRootState; rejectValue: string }
>(
  "payments/verify",
  async ({ reference }, { rejectWithValue }) => {
    if (!reference) return rejectWithValue("Reference is required.");
    try {
      const res = await api.get(ENDPOINTS.verify, {
        params: { reference },
      });
      return normalizeVerification(reference, res.data?.data ?? res.data);
    } catch (err) {
      return rejectWithValue(errorMessage(err, "Could not verify the payment"));
    }
  },
  {
    // Block concurrent verifications — the slice holds a single result
    // slot, so racing calls would clobber each other. Sequential
    // re-verifications (e.g. user taps "check again") are allowed.
    condition: (_, { getState }) =>
      getState().payments.verifyStatus !== "loading",
  },
);

/* ────────────────────────────────────────────────────────────────
 * Slice
 * ──────────────────────────────────────────────────────────────── */

const paymentsSlice = createSlice({
  name: "payments",
  initialState,
  reducers: {
    clearPaymentErrors(state) {
      state.paymentsError = null;
      state.initError = null;
      state.verifyError = null;
    },
    /** Forget the Paystack URL once the user is done with it. */
    clearCheckout(state) {
      state.checkout = null;
      state.initStatus = "idle";
      state.initError = null;
    },
    /** Reset verification state (e.g. after showing a success screen). */
    clearVerification(state) {
      state.verification = null;
      state.verifyStatus = "idle";
      state.verifyError = null;
      state.verifyReference = null;
    },
    /** Dispatch on logout so the next user never sees this user's data. */
    resetPayments() {
      return initialState;
    },
  },
  extraReducers: (builder) => {
    builder
      /* ── list ─────────────────────────────────────────────── */
      .addCase(fetchPayments.pending, (state) => {
        state.paymentsStatus = "loading";
        state.paymentsError = null;
      })
      .addCase(fetchPayments.fulfilled, (state, action) => {
        const { payments, total, page, limit, filters } = action.payload;
        state.paymentsStatus = "succeeded";
        state.payments = payments;
        state.paymentsTotal = total;
        state.paymentsPage = page;
        state.paymentsLimit = limit;
        state.filters = filters;
      })
      .addCase(fetchPayments.rejected, (state, action) => {
        state.paymentsStatus = "failed";
        state.paymentsError = action.payload ?? "Failed to load payments";
      })

      /* ── initialize ───────────────────────────────────────── */
      .addCase(initializePayment.pending, (state) => {
        state.initStatus = "loading";
        state.initError = null;
        state.checkout = null;
      })
      .addCase(initializePayment.fulfilled, (state, action) => {
        state.initStatus = "succeeded";
        state.checkout = action.payload;
      })
      .addCase(initializePayment.rejected, (state, action) => {
        state.initStatus = "failed";
        state.initError = action.payload ?? "Could not start the payment";
      })

      /* ── verify ───────────────────────────────────────────── */
      .addCase(verifyPayment.pending, (state, action) => {
        state.verifyStatus = "loading";
        state.verifyError = null;
        state.verifyReference = action.meta.arg.reference;
      })
      .addCase(verifyPayment.fulfilled, (state, action) => {
        state.verifyStatus = "succeeded";
        state.verification = action.payload;
      })
      .addCase(verifyPayment.rejected, (state, action) => {
        state.verifyStatus = "failed";
        state.verifyError = action.payload ?? "Could not verify the payment";
      });
  },
});

export const {
  clearPaymentErrors,
  clearCheckout,
  clearVerification,
  resetPayments,
} = paymentsSlice.actions;

/* ────────────────────────────────────────────────────────────────
 * Selectors
 * ──────────────────────────────────────────────────────────────── */

/* ── list ─────────────────────────────────────────────────────── */

export const selectPayments = (s: PaymentRootState) => s.payments.payments;
export const selectPaymentsTotal = (s: PaymentRootState) =>
  s.payments.paymentsTotal;
export const selectPaymentsPage = (s: PaymentRootState) =>
  s.payments.paymentsPage;
export const selectPaymentsLimit = (s: PaymentRootState) =>
  s.payments.paymentsLimit;
export const selectPaymentsLoading = (s: PaymentRootState) =>
  s.payments.paymentsStatus === "loading";
export const selectPaymentsError = (s: PaymentRootState) =>
  s.payments.paymentsError;
export const selectPaymentFilters = (s: PaymentRootState) => s.payments.filters;

/** True when another page exists beyond the current one. */
export const selectPaymentsHasMore = (s: PaymentRootState) =>
  s.payments.paymentsPage * s.payments.paymentsLimit < s.payments.paymentsTotal;

export const selectPaymentByReference = (
  s: PaymentRootState,
  reference: string,
) => s.payments.payments.find((p) => p.reference === reference) ?? null;

export const selectPaymentsByOrderId = createSelector(
  [selectPayments, (_: PaymentRootState, orderId: string) => orderId],
  (payments, orderId) => payments.filter((p) => p.orderId === orderId),
);

export const selectPaymentsByStatus = createSelector(
  [selectPayments],
  (payments) =>
    payments.reduce<Partial<Record<PaymentStatus, PaymentTransaction[]>>>(
      (acc, p) => {
        (acc[p.status] ??= []).push(p);
        return acc;
      },
      {},
    ),
);

/** Quick counters for a dashboard header. */
export const selectPaymentStats = createSelector(
  [selectPayments],
  (payments) => ({
    total: payments.length,
    pending: payments.filter((p) => p.status === "pending").length,
    paid: payments.filter((p) => p.status === "paid").length,
    failed: payments.filter((p) => p.status === "failed").length,
    abandoned: payments.filter((p) => p.status === "abandoned").length,
    refunded: payments.filter(
      (p) => p.status === "refunded" || p.status === "partially_refunded",
    ).length,
    collectedMinor: payments
      .filter((p) => p.status === "paid")
      .reduce((sum, p) => sum + p.amountMinor, 0),
  }),
);

/* ── initialize ──────────────────────────────────────────────── */

export const selectCheckout = (s: PaymentRootState) => s.payments.checkout;
export const selectInitializing = (s: PaymentRootState) =>
  s.payments.initStatus === "loading";
export const selectInitError = (s: PaymentRootState) => s.payments.initError;

/* ── verify ──────────────────────────────────────────────────── */

export const selectVerification = (s: PaymentRootState) =>
  s.payments.verification;
export const selectVerifying = (s: PaymentRootState) =>
  s.payments.verifyStatus === "loading";
export const selectVerifyError = (s: PaymentRootState) =>
  s.payments.verifyError;
export const selectVerifyReference = (s: PaymentRootState) =>
  s.payments.verifyReference;

export const selectVerifiedOrder = createSelector([selectVerification], (v) =>
  v?.kind === "order_payment" ? v.order : null,
);

export const selectVerifiedCardSnapshot = createSelector(
  [selectVerification],
  (v) => (v?.kind === "loyalty_application" ? v.cardSnapshot : null),
);

export default paymentsSlice.reducer;
