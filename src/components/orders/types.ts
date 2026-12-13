import type { Order, OrderItem, OrderStatus } from "@/store/slices/orderSlice";
import type { ImageSourcePropType } from "react-native";

/* The UI uses the slice's own types — no parallel "view" types. */
export type { Order, OrderItem, OrderStatus };

export type OrderCourier = {
  name: string;
  phone?: string;
};

/* ───────────────────────────────────────────────────────────────
 * Status groups (backend state machine values)
 * ─────────────────────────────────────────────────────────────── */

/** Orders the customer should still be tracking. */
const ACTIVE_STATUSES = new Set<string>([
  "confirmed",
  "accepted",
  "preparing",
  "ready",
  "ready_for_pickup",
  "picked_up",
  "out_for_delivery",
  "on_the_way",
]);

/** Statuses where a courier is on the road and should be shown. */
export const COURIER_ACTIVE_STATUSES = new Set<string>([
  "picked_up",
  "out_for_delivery",
  "on_the_way",
]);

const FAILED_STATUSES = new Set<string>([
  "cancelled",
  "rejected",
  "payment_failed",
  "refunded",
]);

export const isActiveOrder = (order: Order): boolean =>
  ACTIVE_STATUSES.has(String(order.status));

export const isPastOrder = (order: Order): boolean => !isActiveOrder(order);

export const isFailedOrder = (order: Order): boolean =>
  FAILED_STATUSES.has(String(order.status));

/* ───────────────────────────────────────────────────────────────
 * Stepper
 * ─────────────────────────────────────────────────────────────── */

/** Steps shown in the stepper — failed states have no stepper. */
export const ACTIVE_STEPS: string[] = [
  "confirmed",
  "preparing",
  "on_the_way",
  "delivered",
];

const STEP_INDEX: Record<string, number> = {
  pending: 0,
  pending_payment: 0,
  confirmed: 0,
  accepted: 0,
  preparing: 1,
  ready: 1,
  ready_for_pickup: 1,
  picked_up: 2,
  out_for_delivery: 2,
  on_the_way: 2,
  delivered: 3,
};

export const getStepIndex = (status: OrderStatus): number =>
  STEP_INDEX[String(status)] ?? 0;

/* ───────────────────────────────────────────────────────────────
 * Small helpers
 * ─────────────────────────────────────────────────────────────── */

type Obj = Record<string, unknown>;

const asObj = (v: unknown): Obj | null =>
  v && typeof v === "object" ? (v as Obj) : null;
const str = (v: unknown): string => (typeof v === "string" ? v : "");
const num = (v: unknown): number =>
  typeof v === "number" && Number.isFinite(v) ? v : 0;

const humanize = (raw: string): string => {
  const spaced = raw.replace(/_/g, " ").trim();
  return spaced ? spaced.charAt(0).toUpperCase() + spaced.slice(1) : "";
};

export const formatMinor = (minor: number, currency = "GHS"): string =>
  `${currency} ${(minor / 100).toFixed(2)}`;

export const formatOrderDate = (iso?: string): string => {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.valueOf())) return "";
  return d.toLocaleString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
};

/* ───────────────────────────────────────────────────────────────
 * Labels
 * ─────────────────────────────────────────────────────────────── */

export const STATUS_LABEL: Record<string, string> = {
  pending: "Pending",
  pending_payment: "Awaiting payment",
  confirmed: "Confirmed",
  accepted: "Accepted",
  preparing: "Preparing",
  ready: "Ready",
  ready_for_pickup: "Ready for pickup",
  picked_up: "Picked up",
  out_for_delivery: "On the way",
  on_the_way: "On the way",
  delivered: "Delivered",
  cancelled: "Cancelled",
  rejected: "Rejected",
  payment_failed: "Payment failed",
  refunded: "Refunded",
};

/** Falls back to a humanised string for any status not listed above. */
export const statusLabel = (status: OrderStatus): string => {
  const key = String(status ?? "");
  return STATUS_LABEL[key] ?? (humanize(key) || "Unknown");
};

/* ───────────────────────────────────────────────────────────────
 * Adapters — read UI values off the slice's Order document
 * ─────────────────────────────────────────────────────────────── */

export const orderCurrency = (order: Order): string =>
  order.pricing?.currency ?? "GHS";

/** Branch name when populated, otherwise the order number. */
export const orderRestaurantName = (order: Order, branchName: string): string =>
  branchName || `Order ${order.orderNumber}`;

/** First item image, if any item has one. */
export const orderThumbnail = (order: Order): ImageSourcePropType | null => {
  const withImage = order.items?.find((i) => Boolean(i.imageUrl));
  return withImage?.imageUrl ? { uri: withImage.imageUrl } : null;
};

/**
 * The API populates `courierId` with the courier document on list/detail
 * reads, even though the slice types it as `string | null`. Read it safely.
 */
export const orderCourier = (order: Order): OrderCourier | null => {
  const raw = (order as unknown as { courierId?: unknown }).courierId;
  if (!raw || typeof raw !== "object") return null;

  const c = raw as {
    name?: string;
    firstName?: string;
    lastName?: string;
    phone?: string;
  };
  const name = c.name || [c.firstName, c.lastName].filter(Boolean).join(" ");
  if (!name) return null;
  return { name, phone: c.phone };
};

/** Minutes to arrival, only when the API provides `etaMinutes`. */
export const orderEtaMinutes = (order: Order): number | null => {
  const v = order.etaMinutes;
  return typeof v === "number" ? v : null;
};

/* ───────────────────────────────────────────────────────────────
 * Detail adapters (used by OrderDetailsSheet)
 *
 * The backend snapshot carries more than the slice's types declare
 * (basePriceMinor, lineTotalMinor, delivery.*, loyalty fields), so these
 * read it defensively instead of widening the slice.
 * ─────────────────────────────────────────────────────────────── */

export type OrderLineModifier = { name: string; priceMinor: number };

export type OrderLine = {
  key: string;
  name: string;
  quantity: number;
  modifiers: OrderLineModifier[];
  notes: string;
  lineTotalMinor: number;
};

export const orderLines = (order: Order): OrderLine[] =>
  (order.items ?? []).map((item, index) => {
    const raw = item as unknown as Obj;

    const modifiers: OrderLineModifier[] = (
      Array.isArray(raw.modifiers) ? raw.modifiers : []
    )
      .map((m) => {
        const o = asObj(m) ?? {};
        return { name: str(o.name), priceMinor: num(o.priceMinor) };
      })
      .filter((m) => m.name);

    const quantity = num(raw.quantity) || 1;
    const perUnit =
      (num(raw.basePriceMinor) || num(raw.unitPriceMinor)) +
      modifiers.reduce((s, m) => s + m.priceMinor, 0);

    return {
      key: `${index}-${str(raw.name)}`,
      name: str(raw.name) || "Item",
      quantity,
      modifiers,
      notes: str(raw.notes),
      lineTotalMinor: num(raw.lineTotalMinor) || perUnit * quantity,
    };
  });

export type PricingRow = {
  label: string;
  amountMinor: number;
  deduction?: boolean;
};

/** Subtotal always; every other row only when it is non-zero. */
export const orderPricingRows = (order: Order): PricingRow[] => {
  const p = asObj(order.pricing) ?? {};
  const rows: PricingRow[] = [
    { label: "Subtotal", amountMinor: num(p.subtotalMinor) },
  ];
  const add = (label: string, key: string, deduction = false) => {
    const v = num(p[key]);
    if (v > 0) rows.push({ label, amountMinor: v, deduction });
  };

  add("Add-ons", "modifiersTotalMinor");
  add("Delivery fee", "deliveryFeeMinor");
  add("Service fee", "serviceFeeMinor");
  add("Tax", "taxMinor");
  add("Tip", "tipMinor");
  add("Discount", "discountMinor", true);
  add("Loyalty tier discount", "loyaltyDiscountMinor", true);
  add("Points redeemed", "loyaltyRedeemDiscountMinor", true);
  return rows;
};

const DELIVERY_TYPE_LABEL: Record<string, string> = {
  delivery: "Delivery",
  pickup: "Pickup",
  dine_in: "Dine-in",
};

export const orderDeliveryInfo = (order: Order) => {
  const d = asObj(order.delivery) ?? {};
  const type = str(d.type) || str(order.deliveryType);
  return {
    typeLabel: DELIVERY_TYPE_LABEL[type] ?? humanize(type),
    address: str(d.address) || str(order.address) || str(order.deliveryAddress),
    recipientName: str(d.recipientName),
    recipientPhone: str(d.recipientPhone),
  };
};

const PAYMENT_METHOD_LABEL: Record<string, string> = {
  paystack: "Paystack",
  cash: "Cash",
  loyalty_card: "Loyalty card",
};

const PAYMENT_STATUS_LABEL: Record<string, string> = {
  paid: "Paid",
  unpaid: "Unpaid",
  pending: "Pending",
  pending_payment: "Pending",
  failed: "Failed",
  refunded: "Refunded",
  partially_refunded: "Partially refunded",
};

export const orderPaymentInfo = (order: Order) => {
  const method = str(order.paymentMethod) || str(order.payment?.method);
  const status = str(order.payment?.status);
  return {
    methodLabel: PAYMENT_METHOD_LABEL[method] ?? humanize(method),
    statusLabel: PAYMENT_STATUS_LABEL[status] ?? humanize(status),
    paid: status === "paid",
    reference: str(order.payment?.reference),
    loyaltyCardLast4: str(order.loyaltyCardNumberLast4),
  };
};

export const orderNote = (order: Order): string =>
  str(order.customerNote) || str(order.notes);
