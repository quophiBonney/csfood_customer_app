import AppText from "@/constants/apptext";
import { COLORS } from "@/constants/colors";
import {
  orderBranchName,
  orderItemCount,
  orderTotalAmount,
} from "@/store/slices/orderSlice";
import { Ionicons } from "@expo/vector-icons";
import { Image, StyleSheet, TouchableOpacity, View } from "react-native";
import {
  isFailedOrder,
  Order,
  orderCurrency,
  orderRestaurantName,
  orderThumbnail,
  statusLabel,
} from "./types";

type Props = {
  order: Order;
  onPress: () => void;
  onReorder: () => void;
};

export default function OrderHistoryRow({ order, onPress, onReorder }: Props) {
  const itemCount = orderItemCount(order);
  const placed = order.createdAt ? new Date(order.createdAt) : null;
  const dateLabel =
    placed && !Number.isNaN(placed.valueOf())
      ? placed.toLocaleDateString(undefined, {
          day: "numeric",
          month: "short",
          year: "numeric",
        })
      : "";

  const restaurantName = orderRestaurantName(order, orderBranchName(order));
  const thumbnail = orderThumbnail(order);
  const failed = isFailedOrder(order);

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onPress}
      style={styles.card}
      accessibilityRole="button"
      accessibilityLabel={`Order from ${restaurantName}${
        dateLabel ? `, ${dateLabel}` : ""
      }`}
    >
      {thumbnail ? (
        <Image source={thumbnail} style={styles.thumb} />
      ) : (
        <View
          style={[
            styles.thumb,
            { alignItems: "center", justifyContent: "center" },
          ]}
        >
          <Ionicons name="restaurant-outline" size={22} color="#9CA3AF" />
        </View>
      )}

      <View style={{ flex: 1 }}>
        <View className="flex flex-row justify-between gap-3 items-center">
          <View>
            <AppText
              size="label"
              numberOfLines={1}
              style={{ color: COLORS.text, flex: 1 }}
            >
              {restaurantName}
            </AppText>
            <AppText size="bonney" style={{ color: COLORS.text }}>
              {orderCurrency(order)} {orderTotalAmount(order).toFixed(2)}
            </AppText>
            <AppText
              size="caption2"
              numberOfLines={1}
              style={{ color: COLORS.textMuted, marginTop: 2 }}
            >
              {itemCount} {itemCount === 1 ? "item" : "items"}
              {dateLabel ? ` · ${dateLabel}` : ""}
            </AppText>
          </View>
          <View>
            <TouchableOpacity
              onPress={onReorder}
              activeOpacity={0.85}
              style={styles.reorderBtn}
              accessibilityRole="button"
            >
              <Ionicons name="repeat" size={14} color={COLORS.primary} />
              <AppText size="label" style={{ color: COLORS.primary }}>
                Reorder
              </AppText>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.bottomRow}>
          <View style={[styles.cancelledPill, !failed && styles.deliveredPill]}>
            <AppText
              size="label"
              style={{ color: failed ? "#DC2626" : "#16A34A" }}
            >
              {statusLabel(order.status)}
            </AppText>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: "#fff",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#F3F4F6",
    padding: 12,
  },
  thumb: {
    width: 60,
    height: 60,
    borderRadius: 12,
    backgroundColor: "#F3F4F6",
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  bottomRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 10,
  },
  ratingRow: { flexDirection: "row", gap: 2 },
  cancelledPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: "#FEE2E2",
  },
  deliveredPill: {
    backgroundColor: "#DCFCE7",
  },
  reorderBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
});
