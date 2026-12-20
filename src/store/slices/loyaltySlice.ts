import { api } from "@/services/api";
import {
  createAsyncThunk,
  createSelector,
  createSlice,
} from "@reduxjs/toolkit";

const BASE = "/loyalty/cards";

const ENDPOINTS = {
  tiers: `${BASE}/tiers`,
  myCard: `${BASE}/card/mine`,
  myAccount: `${BASE}/me`,
  myLedger: `${BASE}/me/ledger`,
  myClaims: `${BASE}/me/claims`,
  previewRedemption: `${BASE}/redeem/preview`,
  applicationsMine: `${BASE}/applications/mine`,
  application: (id: string) => `${BASE}/applications/${id}`,
  startNew: `${BASE}/applications`,
  startUpgrade: `${BASE}/applications/upgrade`,
  startRenewal: `${BASE}/applications/renew`,
} as const;

/* ────────────────────────────────────────────────────────────────
 * Types — mirror the backend responses
 * ──────────────────────────────────────────────────────────────── */

export type LoadStatus = "idle" | "loading" | "succeeded" | "failed";

export type TierDesign = {
  primaryColor?: string;
  secondaryColor?: string;
  textColor?: string;
  logoUrl?: string;
  pattern?: "solid" | "gradient" | "waves" | "grid" | "dots";
};

/** Copy of the tier stored on applications and cards (tierSnapshotOf). */
export type TierSnapshot = {
  displayName: string;
  registrationFeeMinor: number;
  discountPercent: number;
  design?: TierDesign;
  validityMonths: number;
};

/** GET /tiers → LoyaltyTier */
export type LoyaltyTier = TierSnapshot & {
  _id: string;
  key: string;
  benefits: string[];
  renewalWindowDays: number;
  sortOrder: number;
  isActive: boolean;
};

export type CardStatus =
  "active" | "expired" | "upgraded" | "cancelled" | "suspended";

export type LoyaltyCard = {
  id: string;
  _id?: string;
  cardNumberMasked: string;
  cardholderName: string;
  tier: TierSnapshot;
  status: CardStatus;
  deviceType: "phone" | "scanner" | null;
  expiresAt: string | null;
  hasDevice: boolean;
  deviceLabel: string | null;
  cardNumber?: string;
};

export type ApplicationType = "new" | "upgrade" | "downgrade" | "renewal";
export type ApplicationStatus = "pending" | "paid" | "cancelled" | "failed";
export type ApplicationKind = "new" | "upgrade" | "renewal";

/** GET /applications/mine and /applications/:id → LoyaltyApplication */
export type LoyaltyApplication = {
  _id: string;
  customerId: string;
  type: ApplicationType;
  tierId: string;
  tierSnapshot: TierSnapshot;
  previousCardId: string | null;
  reference: string;
  amountMinor: number;
  currency: string;
  status: ApplicationStatus;
  cardId: string | null;
  paidAt: string | null;
  createdAt: string | null;
  updatedAt: string | null;
};

/** POST start application → what buildApplication returns. */
export type ApplicationCheckout = {
  applicationId: string;
  reference: string;
  amountMinor: number;
  currency: string;
  status: ApplicationStatus;
  tierId: string;
  tierSnapshot: TierSnapshot;
  /** Paystack page. Null for free tiers (card is issued immediately). */
  authorizationUrl: string | null;
  accessCode: string | null;
  /** Present when the card was issued straight away (free tier). */
  cardSnapshot: LoyaltyCard | null;
};

export type LoyaltyAccountInfo = {
  account: {
    id: string;
    status: string;
    enrolledAt: string | null;
  };
  points: {
    balance: number;
    monthlySpendMinor: number;
    monthlySpendPeriodKey: string | null;
  };
};

export type LedgerType =
  "earn" | "bonus" | "redeem" | "reversal" | "expire" | "adjustment";

export type LedgerEntry = {
  _id: string;
  type: LedgerType;
  pointsDelta: number;
  orderId: string | null;
  orderNumber: string | null;
  discountMinor: number | null;
  currency: string | null;
  reason: string | null;
  createdAt: string | null;
};

export type RedemptionPreview = {
  pointsRequested: number;
  pointsApplicable: number;
  discountMinor: number;
  balanceAfter: number | null;
};

export type ClaimStatus =
  "pending" | "issued" | "redeemed" | "expired" | "cancelled";

/** GET /me/claims → RewardClaim (monthly spend reward) */
export type RewardClaim = {
  _id: string;
  /** Month the claim was earned in, e.g. "2026-12". */
  periodKey: string;
  status: ClaimStatus;
  giftName: string;
  ruleName: string;
  giftValueMinor: number;
  minimumSpendMinor: number;
  qualifiedSpendMinor: number;
  issuedAt: string | null;
  redeemedAt: string | null;
  cancelledReason: string | null;
  createdAt: string | null;
};

export type LoyaltyState = {
  tiers: LoyaltyTier[];
  tiersStatus: LoadStatus;
  tiersError: string | null;

  /** null + status "succeeded" = the customer has no active card. */
  card: LoyaltyCard | null;
  cardStatus: LoadStatus;
  cardError: string | null;

  account: LoyaltyAccountInfo | null;
  accountStatus: LoadStatus;
  accountError: string | null;

  applications: LoyaltyApplication[];
  applicationsStatus: LoadStatus;
  applicationsError: string | null;

  /** The application the customer just started (holds the Paystack URL). */
  checkout: ApplicationCheckout | null;
  /** Starting a new/upgrade/renewal application. */
  submitStatus: LoadStatus;
  submitError: string | null;
  /** Re-checking an application after payment. */
  checkStatus: LoadStatus;
  checkError: string | null;

  ledger: LedgerEntry[];
  ledgerType: LedgerType | null;
  ledgerCursor: string | null;
  ledgerStatus: LoadStatus;
  ledgerError: string | null;

  preview: RedemptionPreview | null;
  previewStatus: LoadStatus;
  previewError: string | null;

  claims: RewardClaim[];
  claimsStatus: LoadStatus;
  claimsError: string | null;
};

const initialState: LoyaltyState = {
  tiers: [],
  tiersStatus: "idle",
  tiersError: null,

  card: null,
  cardStatus: "idle",
  cardError: null,

  account: null,
  accountStatus: "idle",
  accountError: null,

  applications: [],
  applicationsStatus: "idle",
  applicationsError: null,

  checkout: null,
  submitStatus: "idle",
  submitError: null,
  checkStatus: "idle",
  checkError: null,

  ledger: [],
  ledgerType: null,
  ledgerCursor: null,
  ledgerStatus: "idle",
  ledgerError: null,

  preview: null,
  previewStatus: "idle",
  previewError: null,

  claims: [],
  claimsStatus: "idle",
  claimsError: null,
};

type S = { loyalty: LoyaltyState };

/* ────────────────────────────────────────────────────────────────
 * Helpers
 * ──────────────────────────────────────────────────────────────── */

function errorMessage(err: any, fallback: string): string {
  const body = err?.response?.data;
  const e = body?.error ?? body;
  if (typeof e === "string") return e;
  return e?.message ?? err?.message ?? fallback;
}

const normalizeTierSnapshot = (s: any): TierSnapshot => ({
  displayName: s?.displayName ?? "",
  registrationFeeMinor: s?.registrationFeeMinor ?? 0,
  discountPercent: s?.discountPercent ?? 0,
  design: s?.design ?? undefined,
  validityMonths: s?.validityMonths ?? 0,
});

const normalizeTier = (t: any): LoyaltyTier => ({
  ...normalizeTierSnapshot(t),
  _id: String(t._id),
  key: t.key ?? "",
  benefits: Array.isArray(t.benefits) ? t.benefits : [],
  renewalWindowDays: t.renewalWindowDays ?? 30,
  sortOrder: t.sortOrder ?? 0,
  isActive: t.isActive ?? true,
});

const normalizeCard = (c: any): LoyaltyCard => ({
  id: String(c.id ?? c._id),
  cardNumberMasked: c.cardNumberMasked ?? "",
  cardNumber: c.cardNumber ?? undefined,
  cardholderName: c.cardholderName ?? "",
  tier: normalizeTierSnapshot(c.tier ?? c.tierSnapshot),
  deviceType: c.deviceType ?? null,
  status: c.status,
  expiresAt: c.expiresAt ?? null,
  hasDevice: Boolean(c.hasDevice),
  deviceLabel: c.deviceLabel ?? null,
});

const normalizeApplication = (a: any): LoyaltyApplication => ({
  _id: String(a._id),
  customerId: String(a.customerId?._id ?? a.customerId ?? ""),
  type: a.type,
  tierId: String(a.tierId),
  tierSnapshot: normalizeTierSnapshot(a.tierSnapshot),
  previousCardId: a.previousCardId ? String(a.previousCardId) : null,
  reference: a.reference,
  amountMinor: a.amountMinor ?? 0,
  currency: a.currency ?? "GHS",
  status: a.status,
  cardId: a.cardId ? String(a.cardId) : null,
  paidAt: a.paidAt ?? null,
  createdAt: a.createdAt ?? null,
  updatedAt: a.updatedAt ?? null,
});

const normalizeCheckout = (r: any): ApplicationCheckout => ({
  applicationId: String(r.applicationId ?? r._id),
  reference: r.reference,
  amountMinor: r.amountMinor ?? 0,
  currency: r.currency ?? "GHS",
  status: r.status,
  tierId: String(r.tierId),
  tierSnapshot: normalizeTierSnapshot(r.tierSnapshot),
  authorizationUrl: r.authorizationUrl ?? null,
  accessCode: r.accessCode ?? null,
  cardSnapshot: r.cardSnapshot ? normalizeCard(r.cardSnapshot) : null,
});

const normalizeAccount = (r: any): LoyaltyAccountInfo => ({
  account: {
    id: String(r.account?.id),
    status: r.account?.status ?? "active",
    enrolledAt: r.account?.enrolledAt ?? null,
  },
  points: {
    balance: r.points?.balance ?? 0,
    monthlySpendMinor: r.points?.monthlySpendMinor ?? 0,
    monthlySpendPeriodKey: r.points?.monthlySpendPeriodKey ?? null,
  },
});

const normalizeLedgerEntry = (e: any): LedgerEntry => ({
  _id: String(e._id),
  type: e.type,
  pointsDelta: e.pointsDelta ?? 0,
  orderId: e.orderId ? String(e.orderId) : null,
  orderNumber: e.orderNumber ?? null,
  discountMinor: e.discountMinor ?? null,
  currency: e.currency ?? null,
  reason: e.reason ?? null,
  createdAt: e.createdAt ?? null,
});

const normalizeClaim = (c: any): RewardClaim => ({
  _id: String(c._id),
  periodKey: c.periodKey ?? "",
  status: c.status,
  giftName: c.ruleSnapshot?.giftName ?? "",
  ruleName: c.ruleSnapshot?.name ?? "",
  giftValueMinor: c.ruleSnapshot?.giftValueMinor ?? 0,
  minimumSpendMinor: c.ruleSnapshot?.minimumSpendMinor ?? 0,
  qualifiedSpendMinor: c.qualifiedSpendMinor ?? 0,
  issuedAt: c.issuedAt ?? null,
  redeemedAt: c.redeemedAt ?? null,
  cancelledReason: c.cancelledReason ?? null,
  createdAt: c.createdAt ?? null,
});

/* ────────────────────────────────────────────────────────────────
 * Thunks
 * ──────────────────────────────────────────────────────────────── */

/** GET /tiers — active tiers, sorted by the server. */
export const fetchTiers = createAsyncThunk<
  LoyaltyTier[],
  void,
  { rejectValue: string }
>("loyalty/fetchTiers", async (_, { rejectWithValue }) => {
  try {
    const res = await api.get(ENDPOINTS.tiers);
    const list = res.data?.data ?? res.data;
    return (Array.isArray(list) ? list : []).map(normalizeTier);
  } catch (err) {
    return rejectWithValue(
      errorMessage(err, "Failed to load membership tiers"),
    );
  }
});

/** GET /card/mine. The server returns `data: null` when there is no active card. */
export const fetchMyCard = createAsyncThunk<
  LoyaltyCard | null,
  void,
  { rejectValue: string }
>("loyalty/fetchMyCard", async (_, { rejectWithValue }) => {
  try {
    const res = await api.get(ENDPOINTS.myCard);
    const card = res.data?.data ?? null;
    return card ? normalizeCard(card) : null;
  } catch (err) {
    return rejectWithValue(
      errorMessage(err, "Failed to load your loyalty card"),
    );
  }
});

/** GET /me. `data: null` when the customer isn't enrolled yet. */
export const fetchMyAccount = createAsyncThunk<
  LoyaltyAccountInfo | null,
  void,
  { rejectValue: string }
>("loyalty/fetchMyAccount", async (_, { rejectWithValue }) => {
  try {
    const res = await api.get(ENDPOINTS.myAccount);
    const data = res.data?.data ?? null;
    return data ? normalizeAccount(data) : null;
  } catch (err) {
    return rejectWithValue(errorMessage(err, "Failed to load your points"));
  }
});

/** GET /applications/mine, newest first. */
export const fetchMyApplications = createAsyncThunk<
  LoyaltyApplication[],
  void,
  { rejectValue: string }
>("loyalty/fetchMyApplications", async (_, { rejectWithValue }) => {
  try {
    const res = await api.get(ENDPOINTS.applicationsMine);
    const list = res.data?.data ?? res.data;
    return (Array.isArray(list) ? list : []).map(normalizeApplication);
  } catch (err) {
    return rejectWithValue(
      errorMessage(err, "Failed to load your applications"),
    );
  }
});

/**
 * GET /applications/:id. Call this after the customer returns from Paystack.
 * When the application is paid, the card and points are refreshed too.
 */
export const fetchApplication = createAsyncThunk<
  LoyaltyApplication,
  string,
  { rejectValue: string }
>("loyalty/fetchApplication", async (id, { dispatch, rejectWithValue }) => {
  try {
    const res = await api.get(ENDPOINTS.application(id));
    const application = normalizeApplication(res.data?.data ?? res.data);
    if (application.status === "paid") {
      dispatch(fetchMyCard());
      dispatch(fetchMyAccount());
    }
    return application;
  } catch (err) {
    return rejectWithValue(errorMessage(err, "Failed to check your payment"));
  }
});

const START_ENDPOINT: Record<ApplicationKind, string> = {
  new: ENDPOINTS.startNew,
  upgrade: ENDPOINTS.startUpgrade,
  renewal: ENDPOINTS.startRenewal,
};

export const startApplication = createAsyncThunk<
  ApplicationCheckout,
  { kind: ApplicationKind; tierId: string },
  { state: S; rejectValue: string }
>(
  "loyalty/startApplication",
  async ({ kind, tierId }, { dispatch, rejectWithValue }) => {
    if (!tierId) return rejectWithValue("Please choose a tier.");
    try {
      const res = await api.post(START_ENDPOINT[kind], { tierId });
      const result = normalizeCheckout(res.data?.data ?? res.data);
      if (result.status === "paid") {
        dispatch(fetchMyCard());
        dispatch(fetchMyAccount());
      }
      return result;
    } catch (err) {
      return rejectWithValue(
        errorMessage(err, "Could not start your application"),
      );
    }
  },
  {
    // Ignore double taps while a request is in flight.
    condition: (_, { getState }) =>
      getState().loyalty.submitStatus !== "loading",
  },
);

type LedgerArg = { refresh?: boolean; type?: LedgerType | null } | void;

export const fetchLedger = createAsyncThunk<
  {
    entries: LedgerEntry[];
    nextCursor: string | null;
    reset: boolean;
    type: LedgerType | null;
  },
  LedgerArg,
  { state: S; rejectValue: string }
>(
  "loyalty/fetchLedger",
  async (arg, { getState, rejectWithValue }) => {
    const s = getState().loyalty;
    const type = arg?.type === undefined ? s.ledgerType : arg.type;
    const reset = Boolean(arg?.refresh) || type !== s.ledgerType;
    const cursor = reset ? null : s.ledgerCursor;

    try {
      const res = await api.get(ENDPOINTS.myLedger, {
        params: {
          ...(type ? { type } : {}),
          ...(cursor ? { cursor } : {}),
        },
      });
      // Controller shape: { data: entries[], nextCursor }
      const list = res.data?.data;
      return {
        entries: (Array.isArray(list) ? list : []).map(normalizeLedgerEntry),
        nextCursor: res.data?.nextCursor ?? null,
        reset,
        type,
      };
    } catch (err) {
      return rejectWithValue(
        errorMessage(err, "Failed to load points history"),
      );
    }
  },
  {
    condition: (arg, { getState }) => {
      const s = getState().loyalty;
      const type = arg?.type === undefined ? s.ledgerType : arg.type;
      const reset = Boolean(arg?.refresh) || type !== s.ledgerType;
      if (reset) return true;
      if (s.ledgerStatus === "loading") return false;
      // Already loaded everything.
      if (s.ledgerStatus === "succeeded" && s.ledgerCursor === null)
        return false;
      return true;
    },
  },
);

/** POST /redeem/preview. How much discount would these points give? */
export const previewRedemption = createAsyncThunk<
  RedemptionPreview,
  { points: number },
  { rejectValue: string }
>("loyalty/previewRedemption", async ({ points }, { rejectWithValue }) => {
  const whole = Math.floor(Number(points));
  if (!Number.isFinite(whole) || whole < 1) {
    return rejectWithValue("Enter at least 1 point.");
  }
  try {
    const res = await api.post(ENDPOINTS.previewRedemption, { points: whole });
    const d = res.data?.data ?? res.data;
    return {
      pointsRequested: d.pointsRequested ?? whole,
      pointsApplicable: d.pointsApplicable ?? 0,
      discountMinor: d.discountMinor ?? 0,
      balanceAfter: d.balanceAfter ?? null,
    };
  } catch (err) {
    return rejectWithValue(
      errorMessage(err, "Could not calculate the discount"),
    );
  }
});

/** GET /me/claims — the customer's reward claims, newest first (max 50). */
export const fetchMyClaims = createAsyncThunk<
  RewardClaim[],
  void,
  { rejectValue: string }
>("loyalty/fetchMyClaims", async (_, { rejectWithValue }) => {
  try {
    const res = await api.get(ENDPOINTS.myClaims);
    const list = res.data?.data ?? res.data;
    return (Array.isArray(list) ? list : []).map(normalizeClaim);
  } catch (err) {
    return rejectWithValue(errorMessage(err, "Failed to load your rewards"));
  }
});

/* ────────────────────────────────────────────────────────────────
 * Slice
 * ──────────────────────────────────────────────────────────────── */

const loyaltySlice = createSlice({
  name: "loyalty",
  initialState,
  reducers: {
    clearLoyaltyErrors(state) {
      state.tiersError = null;
      state.cardError = null;
      state.accountError = null;
      state.applicationsError = null;
      state.submitError = null;
      state.checkError = null;
      state.ledgerError = null;
      state.previewError = null;
      state.claimsError = null;
    },
    /** Forget the application the customer just started (after they finish or cancel). */
    clearCheckout(state) {
      state.checkout = null;
      state.submitStatus = "idle";
      state.submitError = null;
      state.checkStatus = "idle";
      state.checkError = null;
    },
    clearPreview(state) {
      state.preview = null;
      state.previewStatus = "idle";
      state.previewError = null;
    },
    /** Dispatch on logout so the next user never sees this user's card. */
    resetLoyalty() {
      return initialState;
    },
  },
  extraReducers: (builder) => {
    builder
      /* ── tiers ─────────────────────────────────────────────── */
      .addCase(fetchTiers.pending, (state) => {
        state.tiersStatus = "loading";
        state.tiersError = null;
      })
      .addCase(fetchTiers.fulfilled, (state, action) => {
        state.tiersStatus = "succeeded";
        state.tiers = action.payload;
      })
      .addCase(fetchTiers.rejected, (state, action) => {
        state.tiersStatus = "failed";
        state.tiersError = action.payload ?? "Failed to load membership tiers";
      })

      /* ── card ──────────────────────────────────────────────── */
      .addCase(fetchMyCard.pending, (state) => {
        state.cardStatus = "loading";
        state.cardError = null;
      })
      .addCase(fetchMyCard.fulfilled, (state, action) => {
        state.cardStatus = "succeeded";
        state.card = action.payload
          ? {
              id: action.payload.id,
              cardNumberMasked: action.payload.cardNumberMasked,
              cardholderName: action.payload.cardholderName,
              tier: action.payload.tier,
              status: action.payload.status,
              expiresAt: action.payload.expiresAt,
              hasDevice: action.payload.hasDevice,
              deviceType: action.payload.deviceType,
              deviceLabel: action.payload.deviceLabel,
              cardNumber: action.payload.cardNumber,
            }
          : null;
      })
      .addCase(fetchMyCard.rejected, (state, action) => {
        state.cardStatus = "failed";
        state.cardError = action.payload ?? "Failed to load your loyalty card";
      })

      /* ── account / points ──────────────────────────────────── */
      .addCase(fetchMyAccount.pending, (state) => {
        state.accountStatus = "loading";
        state.accountError = null;
      })
      .addCase(fetchMyAccount.fulfilled, (state, action) => {
        state.accountStatus = "succeeded";
        state.account = action.payload;
      })
      .addCase(fetchMyAccount.rejected, (state, action) => {
        state.accountStatus = "failed";
        state.accountError = action.payload ?? "Failed to load your points";
      })

      /* ── applications ──────────────────────────────────────── */
      .addCase(fetchMyApplications.pending, (state) => {
        state.applicationsStatus = "loading";
        state.applicationsError = null;
      })
      .addCase(fetchMyApplications.fulfilled, (state, action) => {
        state.applicationsStatus = "succeeded";
        state.applications = action.payload;
      })
      .addCase(fetchMyApplications.rejected, (state, action) => {
        state.applicationsStatus = "failed";
        state.applicationsError =
          action.payload ?? "Failed to load your applications";
      })

      /* ── check one application (after payment) ─────────────── */
      .addCase(fetchApplication.pending, (state) => {
        state.checkStatus = "loading";
        state.checkError = null;
      })
      .addCase(fetchApplication.fulfilled, (state, action) => {
        state.checkStatus = "succeeded";
        const app = action.payload;

        const i = state.applications.findIndex((a) => a._id === app._id);
        if (i >= 0) state.applications[i] = app;
        else state.applications.unshift(app);

        if (state.checkout?.applicationId === app._id) {
          state.checkout.status = app.status;
        }
      })
      .addCase(fetchApplication.rejected, (state, action) => {
        state.checkStatus = "failed";
        state.checkError = action.payload ?? "Failed to check your payment";
      })

      /* ── start new / upgrade / renewal ─────────────────────── */
      .addCase(startApplication.pending, (state) => {
        state.submitStatus = "loading";
        state.submitError = null;
        state.checkout = null;
      })
      .addCase(startApplication.fulfilled, (state, action) => {
        state.submitStatus = "succeeded";
        state.checkout = action.payload;
        // Free tier: show the card straight away; fetchMyCard refreshes it.
        if (action.payload.cardSnapshot) {
          state.card = action.payload.cardSnapshot;
          state.cardStatus = "succeeded";
        }
      })
      .addCase(startApplication.rejected, (state, action) => {
        // `condition` skips don't reach here; real failures do.
        state.submitStatus = "failed";
        state.submitError =
          action.payload ?? "Could not start your application";
      })

      /* ── points history ────────────────────────────────────── */
      .addCase(fetchLedger.pending, (state) => {
        state.ledgerStatus = "loading";
        state.ledgerError = null;
      })
      .addCase(fetchLedger.fulfilled, (state, action) => {
        const { entries, nextCursor, reset, type } = action.payload;
        state.ledgerStatus = "succeeded";
        state.ledgerType = type;
        state.ledgerCursor = nextCursor;

        if (reset) {
          state.ledger = entries;
        } else {
          const seen = new Set(state.ledger.map((e) => e._id));
          state.ledger.push(...entries.filter((e) => !seen.has(e._id)));
        }
      })
      .addCase(fetchLedger.rejected, (state, action) => {
        state.ledgerStatus = "failed";
        state.ledgerError = action.payload ?? "Failed to load points history";
      })

      /* ── redemption preview ────────────────────────────────── */
      .addCase(previewRedemption.pending, (state) => {
        state.previewStatus = "loading";
        state.previewError = null;
      })
      .addCase(previewRedemption.fulfilled, (state, action) => {
        state.previewStatus = "succeeded";
        state.preview = action.payload;
      })
      .addCase(previewRedemption.rejected, (state, action) => {
        state.previewStatus = "failed";
        state.preview = null;
        state.previewError =
          action.payload ?? "Could not calculate the discount";
      })

      /* ── reward claims ─────────────────────────────────────── */
      .addCase(fetchMyClaims.pending, (state) => {
        state.claimsStatus = "loading";
        state.claimsError = null;
      })
      .addCase(fetchMyClaims.fulfilled, (state, action) => {
        state.claimsStatus = "succeeded";
        state.claims = action.payload;
      })
      .addCase(fetchMyClaims.rejected, (state, action) => {
        state.claimsStatus = "failed";
        state.claimsError = action.payload ?? "Failed to load your rewards";
      });
  },
});

export const { clearLoyaltyErrors, clearCheckout, clearPreview, resetLoyalty } =
  loyaltySlice.actions;

/* ────────────────────────────────────────────────────────────────
 * Selectors
 * ──────────────────────────────────────────────────────────────── */

export const selectLoyaltyTiers = (s: S) => s.loyalty.tiers;
export const selectTiersLoading = (s: S) => s.loyalty.tiersStatus === "loading";
export const selectTiersError = (s: S) => s.loyalty.tiersError;

export const selectLoyaltyCard = (s: S) => s.loyalty.card;
export const selectCardLoading = (s: S) => s.loyalty.cardStatus === "loading";
export const selectCardError = (s: S) => s.loyalty.cardError;
/** True once the card request has finished, so "no card" isn't shown while loading. */
export const selectCardLoaded = (s: S) =>
  s.loyalty.cardStatus === "succeeded" || s.loyalty.cardStatus === "failed";

/** The card is past its expiry date (the server keeps status "active" until replaced). */
export const selectIsCardExpired = (s: S) => {
  const exp = s.loyalty.card?.expiresAt;
  return Boolean(exp) && new Date(exp as string).getTime() < Date.now();
};

/** Active and not past its expiry date. */
export const selectHasActiveCard = (s: S) => {
  const card = s.loyalty.card;
  return Boolean(card) && card!.status === "active" && !selectIsCardExpired(s);
};

/** Whole days until expiry. Null when the tier never expires or there is no card. */
export const selectCardDaysLeft = (s: S): number | null => {
  const exp = s.loyalty.card?.expiresAt;
  if (!exp) return null;
  return Math.ceil((new Date(exp).getTime() - Date.now()) / 86_400_000);
};

/** Tier discount for the cart/checkout. 0 when there is no usable card. */
export const selectLoyaltyDiscountPercent = (s: S) =>
  selectHasActiveCard(s) ? (s.loyalty.card?.tier.discountPercent ?? 0) : 0;

/** Tiers that cost more than the current card, i.e. the ones the customer can upgrade to. */
export const selectUpgradeTiers = createSelector(
  [selectLoyaltyTiers, selectLoyaltyCard],
  (tiers, card) =>
    card
      ? tiers.filter(
          (t) => t.registrationFeeMinor > card.tier.registrationFeeMinor,
        )
      : [],
);

export const selectLoyaltyAccount = (s: S) => s.loyalty.account;
export const selectPointsBalance = (s: S) =>
  s.loyalty.account?.points.balance ?? 0;
export const selectAccountLoading = (s: S) =>
  s.loyalty.accountStatus === "loading";

export const selectApplications = (s: S) => s.loyalty.applications;
export const selectApplicationsLoading = (s: S) =>
  s.loyalty.applicationsStatus === "loading";

/** Newest application still waiting for payment. */
export const selectPendingApplication = createSelector(
  [selectApplications],
  (apps) => apps.find((a) => a.status === "pending") ?? null,
);

export const selectCheckout = (s: S) => s.loyalty.checkout;
export const selectSubmitting = (s: S) => s.loyalty.submitStatus === "loading";
export const selectSubmitError = (s: S) => s.loyalty.submitError;
export const selectChecking = (s: S) => s.loyalty.checkStatus === "loading";
export const selectCheckError = (s: S) => s.loyalty.checkError;

export const selectLedger = (s: S) => s.loyalty.ledger;
export const selectLedgerType = (s: S) => s.loyalty.ledgerType;
export const selectLedgerLoading = (s: S) =>
  s.loyalty.ledgerStatus === "loading";
export const selectLedgerError = (s: S) => s.loyalty.ledgerError;
/** More pages exist (the server sent a cursor). */
export const selectLedgerHasMore = (s: S) => s.loyalty.ledgerCursor !== null;

export const selectRedemptionPreview = (s: S) => s.loyalty.preview;
export const selectPreviewLoading = (s: S) =>
  s.loyalty.previewStatus === "loading";
export const selectPreviewError = (s: S) => s.loyalty.previewError;

export const selectClaims = (s: S) => s.loyalty.claims;
export const selectClaimsLoading = (s: S) =>
  s.loyalty.claimsStatus === "loading";
export const selectClaimsError = (s: S) => s.loyalty.claimsError;

/** Gifts the customer can collect right now (status "issued"). */
export const selectAvailableClaims = createSelector([selectClaims], (claims) =>
  claims.filter((c) => c.status === "issued"),
);

/** Redeemed, expired or cancelled claims, for a history list. */
export const selectPastClaims = createSelector([selectClaims], (claims) =>
  claims.filter((c) => c.status !== "issued" && c.status !== "pending"),
);

export default loyaltySlice.reducer;
