import AppText from "@/constants/apptext";
import { COLORS } from "@/constants/colors";
import { Ionicons } from "@expo/vector-icons";
import { Image, StyleSheet, TouchableOpacity, View } from "react-native";
import OrderStatusStepper from "./OrderStatusStepper";
import { Order, STATUS_LABEL } from "./types";

type Props = {
  order: Order;
  onTrack: () => void;
  onCallCourier?: () => void;
  onChatCourier?: () => void;
};

export default function ActiveOrderCard({
  order,
  onTrack,
  onCallCourier,
  onChatCourier,
}: Props) {
  const itemsSummary = order.items
    .map((i) => `${i.quantity}× ${i.name}`)
    .join(" · ");

  return (
    <View style={styles.card}>
      {/* Top: status + ETA */}
      <View style={styles.topRow}>
        <View style={styles.statusPill}>
          <View style={styles.statusDot} />
          <AppText size="label" style={{ color: COLORS.primary }}>
            {STATUS_LABEL[order.status]}
          </AppText>
        </View>

        {order.etaMinutes ? (
          <View style={styles.etaWrap}>
            <AppText size="label" style={{ color: COLORS.textMuted }}>
              ETA
            </AppText>
            <AppText size="header2" style={{ color: COLORS.text }}>
              {order.etaMinutes} min
            </AppText>
          </View>
        ) : null}
      </View>

      {/* Restaurant row */}
      <View style={styles.restaurantRow}>
        <Image source={order.restaurant.image} style={styles.thumb} />
        <View style={{ flex: 1 }}>
          <AppText
            size="bonney"
            numberOfLines={1}
            style={{ color: COLORS.text }}
          >
            {order.restaurant.name}
          </AppText>
          <AppText
            size="label"
            numberOfLines={1}
            style={{ color: COLORS.textMuted, marginTop: 2 }}
          >
            {itemsSummary}
          </AppText>
        </View>
        <AppText size="bonney" style={{ color: COLORS.text }}>
          GHS {order.total.toFixed(2)}
        </AppText>
      </View>

      {/* Stepper */}
      <OrderStatusStepper status={order.status} />

      {/* Courier (only once picked up) */}
      {order.courier &&
        (order.status === "picked_up" || order.status === "on_the_way") && (
          <View style={styles.courierRow}>
            <View style={styles.courierAvatar}>
              <Ionicons name="person" size={18} color={COLORS.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <AppText size="label" style={{ color: COLORS.textMuted }}>
                Your courier
              </AppText>
              <AppText size="bonney" style={{ color: COLORS.text }}>
                {order.courier.name}
              </AppText>
            </View>

            {onChatCourier ? (
              <TouchableOpacity
                onPress={onChatCourier}
                style={styles.courierBtn}
                activeOpacity={0.85}
              >
                <Ionicons
                  name="chatbubble-ellipses-outline"
                  size={18}
                  color={COLORS.primary}
                />
              </TouchableOpacity>
            ) : null}

            {onCallCourier ? (
              <TouchableOpacity
                onPress={onCallCourier}
                style={styles.courierBtn}
                activeOpacity={0.85}
              >
                <Ionicons
                  name="call-outline"
                  size={18}
                  color={COLORS.primary}
                />
              </TouchableOpacity>
            ) : null}
          </View>
        )}

      {/* CTA */}
      <TouchableOpacity
        onPress={onTrack}
        activeOpacity={0.85}
        style={styles.cta}
        accessibilityRole="button"
        accessibilityLabel="Track order"
      >
        <Ionicons name="navigate" size={18} color="#fff" />
        <AppText size="bonney" style={styles.ctaText}>
          Track order
        </AppText>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#fff",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#F3F4F6",
    padding: 16,
    gap: 14,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: "#FFF7ED",
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.primary,
  },
  etaWrap: { alignItems: "flex-end" },

  restaurantRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  thumb: {
    width: 52,
    height: 52,
    borderRadius: 12,
    backgroundColor: "#F3F4F6",
  },

  courierRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingTop: 4,
    borderTopWidth: 1,
    borderTopColor: "#F3F4F6",
    marginTop: 2,
  },
  courierAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#FFF7ED",
    alignItems: "center",
    justifyContent: "center",
  },
  courierBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#F3F4F6",
    alignItems: "center",
    justifyContent: "center",
  },

  cta: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    height: 48,
    borderRadius: 14,
    backgroundColor: COLORS.primary,
  },
  ctaText: { color: "#fff", fontWeight: "700" },
});
