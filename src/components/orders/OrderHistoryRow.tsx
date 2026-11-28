import AppText from "@/constants/apptext";
import { COLORS } from "@/constants/colors";
import { Ionicons } from "@expo/vector-icons";
import { Image, StyleSheet, TouchableOpacity, View } from "react-native";
import { Order } from "./types";

type Props = {
  order: Order;
  onPress: () => void;
  onReorder: () => void;
};

export default function OrderHistoryRow({ order, onPress, onReorder }: Props) {
  const itemCount = order.items.reduce((s, i) => s + i.quantity, 0);
  const placed = new Date(order.placedAt);
  const dateLabel = placed.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  const cancelled = order.status === "cancelled";

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onPress}
      style={styles.card}
      accessibilityRole="button"
      accessibilityLabel={`Order from ${order.restaurant.name}, ${dateLabel}`}
    >
      <Image source={order.restaurant.image} style={styles.thumb} />

      <View style={{ flex: 1 }}>
        <View style={styles.topRow}>
          <AppText
            size="bonney"
            numberOfLines={1}
            style={{ color: COLORS.text, flex: 1 }}
          >
            {order.restaurant.name}
          </AppText>
          <AppText size="bonney" style={{ color: COLORS.text }}>
            GHS {order.total.toFixed(2)}
          </AppText>
        </View>

        <AppText
          size="label"
          numberOfLines={1}
          style={{ color: COLORS.textMuted, marginTop: 2 }}
        >
          {itemCount} {itemCount === 1 ? "item" : "items"} · {dateLabel}
        </AppText>

        <View style={styles.bottomRow}>
          {cancelled ? (
            <View style={styles.cancelledPill}>
              <AppText size="label" style={{ color: "#DC2626" }}>
                Cancelled
              </AppText>
            </View>
          ) : order.rating != null ? (
            <View style={styles.ratingRow}>
              {[1, 2, 3, 4, 5].map((n) => (
                <Ionicons
                  key={n}
                  name={n <= order.rating! ? "star" : "star-outline"}
                  size={14}
                  color={COLORS.yellow}
                />
              ))}
            </View>
          ) : (
            <View style={{ flex: 1 }} />
          )}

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
