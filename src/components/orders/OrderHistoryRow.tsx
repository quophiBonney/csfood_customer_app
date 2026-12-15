import AppText from "@/constants/apptext";
import { COLORS } from "@/constants/colors";
import { orderTotalAmount } from "@/store/slices/orderSlice";
import { Ionicons } from "@expo/vector-icons";
import { Image, StyleSheet, TouchableOpacity, View } from "react-native";
import {
  isFailedOrder,
  Order,
  orderCurrency,
  orderThumbnail,
  statusLabel,
} from "./types";

type Props = {
  order: Order;
  onPress: () => void;
  onReorder: () => void;
  onRate?: () => void;
};

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

/** "18 Mar, 7:42 PM" */
const formatPlaced = (iso?: string): string => {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.valueOf())) return "";
  const day = String(d.getDate()).padStart(2, "0");
  const hours24 = d.getHours();
  const hours12 = hours24 % 12 || 12;
  const minutes = String(d.getMinutes()).padStart(2, "0");
  const meridiem = hours24 >= 12 ? "PM" : "AM";
  return `${day} ${MONTHS[d.getMonth()]}, ${hours12}:${minutes} ${meridiem}`;
};

export default function OrderHistoryRow({
  order,
  onPress,
  onReorder,
  onRate,
}: Props) {
  const thumbnail = orderThumbnail(order);
  const failed = isFailedOrder(order);
  const delivered = String(order.status) === "delivered";

  const itemsLine = (order.items ?? [])
    .map((item) => `${item.quantity}× ${item.name ?? "Item"}`)
    .join(" · ");

  const placed = formatPlaced(order.createdAt);

  const pillStyle = failed
    ? styles.pillFailed
    : delivered
      ? styles.pillDelivered
      : styles.pillNeutral;
  const pillColor = failed ? "#DC2626" : delivered ? "#16803C" : "#6B7280";

  return (
    <TouchableOpacity
      activeOpacity={0.9}
      onPress={onPress}
      style={styles.card}
      accessibilityRole="button"
      accessibilityLabel={`Order ${order.orderNumber}${
        placed ? `, ${placed}` : ""
      }`}
    >
      <View style={styles.topRow}>
        {thumbnail ? (
          <Image source={thumbnail} style={styles.thumb} />
        ) : (
          <View style={[styles.thumb, styles.thumbPlaceholder]}>
            <Ionicons name="restaurant-outline" size={20} color="#9CA3AF" />
          </View>
        )}

        <View style={styles.info}>
          <AppText size="bonney" numberOfLines={1} style={styles.orderNumber}>
            #{order.orderNumber}
          </AppText>
          {placed ? (
            <AppText size="caption2" numberOfLines={1} style={styles.date}>
              {placed}
            </AppText>
          ) : null}
          {itemsLine ? (
            <AppText size="caption2" numberOfLines={1} style={styles.items}>
              {itemsLine}
            </AppText>
          ) : null}
        </View>

        <View style={[styles.pill, pillStyle]}>
          {delivered ? (
            <Ionicons name="checkmark" size={11} color={pillColor} />
          ) : null}
          <AppText
            size="caption2"
            style={[styles.pillText, { color: pillColor }]}
          >
            {statusLabel(order.status)}
          </AppText>
        </View>
      </View>

      <View style={styles.divider} />

      <View style={styles.bottomRow}>
        <AppText size="bonney" style={styles.total}>
          {orderCurrency(order)} {orderTotalAmount(order).toFixed(2)}
        </AppText>

        <View style={styles.actions}>
          <TouchableOpacity
            onPress={onRate}
            disabled={!onRate}
            activeOpacity={0.7}
            style={styles.rateBtn}
            accessibilityRole="button"
            accessibilityLabel="Rate order"
          >
            <Ionicons name="star-outline" size={14} color={COLORS.textMuted} />
            <AppText size="label" style={styles.rateText}>
              Rate
            </AppText>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={onReorder}
            activeOpacity={0.85}
            style={styles.reorderBtn}
            accessibilityRole="button"
            accessibilityLabel="Reorder"
          >
            <AppText size="label" style={styles.reorderText}>
              Reorder
            </AppText>
          </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#EFECE6",
    paddingHorizontal: 14,
    paddingTop: 14,
    paddingBottom: 12,
    shadowColor: "#111827",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 10,
    elevation: 2,
  },

  topRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
  },
  thumb: {
    width: 56,
    height: 56,
    borderRadius: 12,
    backgroundColor: "#F3F4F6",
  },
  thumbPlaceholder: { alignItems: "center", justifyContent: "center" },

  info: { flex: 1, minWidth: 0 },
  orderNumber: { color: COLORS.text, fontWeight: "700" },
  date: { color: COLORS.textMuted, fontSize: 11, marginTop: 2 },
  items: { color: COLORS.textMuted, fontSize: 11, marginTop: 8 },

  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
  },
  pillDelivered: { backgroundColor: "#E8F6EC", borderColor: "#CDEBD6" },
  pillFailed: { backgroundColor: "#FEE2E2", borderColor: "#FECACA" },
  pillNeutral: { backgroundColor: "#F3F4F6", borderColor: "#E5E7EB" },
  pillText: { fontSize: 10.5, fontWeight: "600" },

  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: "#E7E3DC",
    marginTop: 12,
  },

  bottomRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 12,
  },
  total: {
    color: COLORS.text,
    fontWeight: "800",
    fontVariant: ["tabular-nums"],
  },
  actions: { flexDirection: "row", alignItems: "center", gap: 16 },
  rateBtn: { flexDirection: "row", alignItems: "center", gap: 4 },
  rateText: { color: COLORS.textMuted, fontWeight: "500" },
  reorderBtn: {
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: 12,
    backgroundColor: "#FDEBE0",
  },
  reorderText: { color: COLORS.primary, fontWeight: "700" },
});
