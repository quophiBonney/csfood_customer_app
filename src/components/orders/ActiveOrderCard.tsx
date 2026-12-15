import AppText from "@/constants/apptext";
import { COLORS } from "@/constants/colors";
import {
  orderBranchName,
  orderItemCount,
  orderTotalAmount,
  type BranchSnapshot,
} from "@/store/slices/orderSlice";
import { Ionicons } from "@expo/vector-icons";
import { Image, StyleSheet, TouchableOpacity, View } from "react-native";
import {
  getStepIndex,
  Order,
  orderCurrency,
  orderEtaMinutes,
  OrderItem,
  orderThumbnail,
} from "./types";

type Props = {
  order: Order;
  onTrack: () => void;
  onReceipt?: () => void;
  onPressDetails?: () => void;
};

const STEP_LABELS = ["Order placed", "Preparing", "On the way", "Delivered"];

/** Shown in the banner when the API doesn't provide an ETA. */
const BANNER_FALLBACK = [
  "Order confirmed",
  "Preparing your order",
  "On the way to you",
  "Delivered",
];

const itemLine = (item: OrderItem) =>
  `${item.quantity}× ${item.name ?? "Item"}`;

export default function ActiveOrderCard({
  order,
  onTrack,
  onReceipt,
  onPressDetails,
}: Props) {
  const currency = orderCurrency(order);
  const currentIndex = getStepIndex(order.status);
  const lastIndex = STEP_LABELS.length - 1;

  const eta = orderEtaMinutes(order);
  const bannerText =
    eta != null
      ? eta <= 0
        ? "Arriving now"
        : `Arriving in ${eta} ${eta === 1 ? "min" : "mins"}`
      : (BANNER_FALLBACK[currentIndex] ?? BANNER_FALLBACK[0]);

  const items = order.items ?? [];
  const firstLine = items[0] ? itemLine(items[0]) : "";
  const restLine = items.slice(1).map(itemLine).join(", ");

  const branchObj =
    order.branch && typeof order.branch === "object"
      ? (order.branch as BranchSnapshot)
      : null;
  const metaLine = [orderBranchName(order), branchObj?.city]
    .filter(Boolean)
    .join(" · ");

  const thumbnail = orderThumbnail(order);
  const itemCount = orderItemCount(order);

  return (
    <View style={styles.card}>
      {/* ── Header: order number + total ───────────────────── */}
      <View style={styles.section}>
        <View style={styles.headerRow}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <AppText size="label" style={styles.caption}>
              ORDER NUMBER
            </AppText>
            <AppText size="bonney" numberOfLines={1}>
              #{order.orderNumber}
            </AppText>
          </View>

          <View style={styles.totalCol}>
            <AppText size="label" style={styles.caption}>
              Total
            </AppText>
            <AppText size="bonney">
              {currency} {orderTotalAmount(order).toFixed(2)}
            </AppText>
          </View>
        </View>

        {/* ── Arrival banner ──────────────────────────────── */}
        <View style={styles.banner}>
          <Ionicons name="time-outline" size={17} color={COLORS.primary} />
          <AppText size="label" numberOfLines={1} style={styles.bannerText}>
            {bannerText}
          </AppText>
          <View style={styles.liveHalo}>
            <View style={styles.liveDot} />
          </View>
        </View>

        {/* ── Stepper ─────────────────────────────────────── */}
        <View style={styles.stepper}>
          {STEP_LABELS.map((label, index) => {
            const done = index < currentIndex;
            const current = index === currentIndex;
            const leftActive = index <= currentIndex;
            const rightActive = index < currentIndex;

            return (
              <View key={label} style={styles.stepCol}>
                <View style={styles.stepTrack}>
                  <View
                    style={[
                      styles.line,
                      index === 0
                        ? styles.lineHidden
                        : leftActive && styles.lineActive,
                    ]}
                  />

                  <View style={styles.stepSlot}>
                    {current ? (
                      <View style={styles.halo}>
                        <View style={styles.dotFilled}>
                          <View style={styles.dotCore} />
                        </View>
                      </View>
                    ) : done ? (
                      <View style={styles.dotFilled}>
                        <Ionicons name="checkmark" size={14} color="#FFFFFF" />
                      </View>
                    ) : (
                      <View style={styles.dotEmpty} />
                    )}
                  </View>

                  <View
                    style={[
                      styles.line,
                      index === lastIndex
                        ? styles.lineHidden
                        : rightActive && styles.lineActive,
                    ]}
                  />
                </View>

                <AppText
                  size="label"
                  numberOfLines={1}
                  style={[
                    styles.stepLabel,
                    done && styles.stepLabelDone,
                    current && styles.stepLabelCurrent,
                  ]}
                >
                  {label}
                </AppText>
              </View>
            );
          })}
        </View>
      </View>

      <View style={styles.divider} />

      {/* ── Items ──────────────────────────────────────────── */}
      <View style={styles.section}>
        <AppText size="label" style={styles.caption}>
          YOUR ITEMS
        </AppText>

        <TouchableOpacity
          style={styles.itemRow}
          onPress={onPressDetails}
          disabled={!onPressDetails}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel="View order details"
        >
          <View style={styles.thumbWrap}>
            {thumbnail ? (
              <Image source={thumbnail} style={styles.thumb} />
            ) : (
              <View style={[styles.thumb, styles.thumbPlaceholder]}>
                <Ionicons name="restaurant-outline" size={22} color="#9CA3AF" />
              </View>
            )}
            <View style={styles.countBadge}>
              <AppText size="label" style={styles.countText}>
                {itemCount}
              </AppText>
            </View>
          </View>

          <View style={{ flex: 1, minWidth: 0 }}>
            {firstLine ? (
              <AppText size="label" numberOfLines={1} style={styles.itemTitle}>
                {firstLine}
              </AppText>
            ) : null}
            {restLine ? (
              <AppText size="label" numberOfLines={1} style={styles.itemRest}>
                {restLine}
              </AppText>
            ) : null}
            {metaLine ? (
              <AppText size="label" numberOfLines={1} style={styles.itemMeta}>
                {metaLine}
              </AppText>
            ) : null}
          </View>
        </TouchableOpacity>

        {/* ── Actions ───────────────────────────────────── */}
        <View style={styles.actions}>
          <TouchableOpacity
            onPress={onTrack}
            style={styles.trackBtn}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel="Track live order"
          >
            <AppText size="bonney" style={styles.trackText}>
              Track order
            </AppText>
            <Ionicons name="chevron-forward" size={16} color="#FFFFFF" />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={onReceipt}
            disabled={!onReceipt}
            style={styles.receiptBtn}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel="View receipt"
          >
            <AppText size="label" style={styles.receiptText}>
              Receipt
            </AppText>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

/* ────────────────────────────────────────────────────────────────
 * Support card — rendered once under the list of active orders
 * ──────────────────────────────────────────────────────────────── */

export function OrderSupportCard({ onPress }: { onPress?: () => void }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={!onPress}
      activeOpacity={0.85}
      style={styles.supportCard}
      accessibilityRole="button"
      accessibilityLabel="Get help with your order"
    >
      <View style={styles.supportIcon}>
        <Ionicons name="headset-outline" size={20} color={COLORS.text} />
      </View>

      <View style={{ flex: 1, minWidth: 0 }}>
        <AppText size="label" style={styles.supportTitle}>
          Need help with your order?
        </AppText>
        <AppText size="label" style={styles.supportSub}>
          Our support team is here for you
        </AppText>
      </View>

      <Ionicons name="chevron-forward" size={16} color={COLORS.textMuted} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "#EFECE6",
    overflow: "hidden",
    shadowColor: "#111827",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.05,
    shadowRadius: 18,
    elevation: 3,
  },
  section: { padding: 16, gap: 14 },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: "#E7E3DC",
  },

  /* header */
  headerRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    gap: 12,
  },
  totalCol: { alignItems: "flex-end" },
  caption: {
    color: COLORS.textMuted,
    fontSize: 10.5,
    letterSpacing: 0.8,
    fontWeight: "600",
  },
  bigValue: {
    color: COLORS.text,
    fontSize: 20,
    fontWeight: "800",
    marginTop: 2,
    fontVariant: ["tabular-nums"],
  },

  /* banner */
  banner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderRadius: 16,
    backgroundColor: "#FDEBE0",
  },
  bannerText: {
    flex: 1,
    color: COLORS.primary,
    fontWeight: "700",
  },
  liveHalo: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: "rgba(249, 115, 22, 0.22)",
    alignItems: "center",
    justifyContent: "center",
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.primary,
  },

  /* stepper */
  stepper: { flexDirection: "row" },
  stepCol: { flex: 1, alignItems: "center", gap: 6 },
  stepTrack: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
  },
  stepSlot: {
    width: 34,
    height: 34,
    alignItems: "center",
    justifyContent: "center",
  },
  line: { flex: 1, height: 2, backgroundColor: "#E5E7EB" },
  lineActive: { backgroundColor: COLORS.primary },
  lineHidden: { backgroundColor: "transparent" },
  halo: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "rgba(249, 115, 22, 0.18)",
    alignItems: "center",
    justifyContent: "center",
  },
  dotFilled: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  dotCore: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#FFFFFF",
  },
  dotEmpty: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#FFFFFF",
    borderWidth: 1.5,
    borderColor: "#D1D5DB",
  },
  stepLabel: {
    color: COLORS.textMuted,
    fontSize: 10.5,
    textAlign: "center",
  },
  stepLabelDone: { color: COLORS.text, fontWeight: "500" },
  stepLabelCurrent: { color: COLORS.text, fontWeight: "700" },

  /* items */
  itemRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  thumbWrap: { width: 64, height: 64 },
  thumb: {
    width: 64,
    height: 64,
    borderRadius: 14,
    backgroundColor: "#F3F4F6",
  },
  thumbPlaceholder: { alignItems: "center", justifyContent: "center" },
  countBadge: {
    position: "absolute",
    right: 4,
    bottom: 4,
    minWidth: 20,
    height: 20,
    paddingHorizontal: 4,
    borderRadius: 7,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 3,
    elevation: 2,
  },
  countText: { color: COLORS.text, fontSize: 11, fontWeight: "700" },
  itemTitle: { color: COLORS.text, fontWeight: "700" },
  itemRest: { color: COLORS.textMuted, marginTop: 3 },
  itemMeta: { color: COLORS.textMuted, fontSize: 11, marginTop: 5 },

  /* actions */
  actions: { flexDirection: "row", alignItems: "center", gap: 10 },
  trackBtn: {
    flex: 1,
    height: 50,
    borderRadius: 16,
    backgroundColor: COLORS.primary,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 4,
  },
  trackText: { color: "#FFFFFF", fontWeight: "700" },
  receiptBtn: {
    height: 50,
    paddingHorizontal: 22,
    borderRadius: 16,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E7E3DC",
    alignItems: "center",
    justifyContent: "center",
  },
  receiptText: { color: COLORS.text, fontWeight: "600" },

  /* support card */
  supportCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: 18,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#EFECE6",
  },
  supportIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#F3EFE8",
    alignItems: "center",
    justifyContent: "center",
  },
  supportTitle: { color: COLORS.text, fontWeight: "700" },
  supportSub: { color: COLORS.textMuted, fontSize: 11, marginTop: 2 },
});
