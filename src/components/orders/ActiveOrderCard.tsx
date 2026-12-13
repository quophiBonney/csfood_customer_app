import AppText from "@/constants/apptext";
import { COLORS } from "@/constants/colors";
import { orderBranchName, orderTotalAmount } from "@/store/slices/orderSlice";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import {
  COURIER_ACTIVE_STATUSES,
  Order,
  orderCourier,
  orderCurrency,
  orderEtaMinutes,
  orderRestaurantName,
  statusLabel,
} from "./types";

type Props = {
  order: Order;
  onTrack: () => void;
  onPressDetails?: () => void;
  onCallCourier?: () => void;
  onChatCourier?: () => void;
};

export default function ActiveOrderCard({
  order,
  onTrack,
  onPressDetails,
  onCallCourier,
  onChatCourier,
}: Props) {
  const itemsSummary = (order.items ?? [])
    .map((item) => `${item.quantity}× ${item.name ?? "Item"}`)
    .join(" · ");

  const courier = orderCourier(order);
  const showCourier =
    Boolean(courier) && COURIER_ACTIVE_STATUSES.has(String(order.status));

  const eta = orderEtaMinutes(order);
  const etaText =
    eta != null ? (eta <= 0 ? "Arriving now" : `${eta} min`) : null;

  const restaurantName = orderRestaurantName(order, orderBranchName(order));

  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
        <View style={styles.statusPill}>
          <View style={styles.statusDotOuter}>
            <View style={styles.statusDotInner} />
          </View>
          <AppText size="label" style={styles.statusText}>
            {statusLabel(order.status)}
          </AppText>
        </View>

        {etaText ? (
          <View style={styles.etaContainer}>
            <AppText size="label" style={styles.etaCaption}>
              EST. ARRIVAL
            </AppText>
            <AppText size="body2" style={styles.etaValue}>
              {etaText}
            </AppText>
          </View>
        ) : null}
      </View>

      <View style={styles.restaurantRow}>
        <TouchableOpacity
          style={styles.restaurantMeta}
          onPress={onPressDetails}
          disabled={!onPressDetails}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel={`View details for order from ${restaurantName}`}
        >
          <AppText
            size="bonney"
            numberOfLines={1}
            style={styles.restaurantName}
          >
            {restaurantName}
          </AppText>
          <AppText size="label" numberOfLines={1} style={styles.itemsSummary}>
            {itemsSummary}
          </AppText>
        </TouchableOpacity>

        <View style={styles.priceBadge}>
          <AppText size="body2" style={styles.priceText}>
            {orderCurrency(order)} {orderTotalAmount(order).toFixed(2)}
          </AppText>
        </View>
      </View>

      {showCourier && courier ? (
        <View style={styles.courierRow}>
          <View style={styles.courierAvatar}>
            <MaterialCommunityIcons
              name="bike-fast"
              size={18}
              color={COLORS.primary}
            />
          </View>

          <View style={styles.courierInfo}>
            <AppText size="label" numberOfLines={1} style={styles.courierName}>
              {courier.name}
            </AppText>
          </View>

          <View style={styles.courierActions}>
            {onChatCourier ? (
              <TouchableOpacity
                onPress={onChatCourier}
                style={styles.iconBtn}
                activeOpacity={0.75}
                accessibilityRole="button"
                accessibilityLabel={`Message ${courier.name}`}
              >
                <Ionicons
                  name="chatbubble-ellipses-outline"
                  size={18}
                  color={COLORS.text}
                />
              </TouchableOpacity>
            ) : null}

            {onCallCourier ? (
              <TouchableOpacity
                onPress={onCallCourier}
                style={styles.iconBtnPrimary}
                activeOpacity={0.75}
                accessibilityRole="button"
                accessibilityLabel={`Call ${courier.name}`}
              >
                <Ionicons name="call" size={17} color={COLORS.primary} />
              </TouchableOpacity>
            ) : null}
          </View>
        </View>
      ) : null}

      <TouchableOpacity
        onPress={onTrack}
        style={styles.cta}
        activeOpacity={0.85}
        accessibilityRole="button"
        accessibilityLabel="Track live order"
      >
        <Ionicons name="navigate" size={17} color="#FFFFFF" />
        <AppText size="bonney" style={styles.ctaText}>
          Track order
        </AppText>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 22,
    borderWidth: 1,
    borderColor: "#EFECE6",
    padding: 16,
    gap: 14,
    shadowColor: "#111827",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.05,
    shadowRadius: 18,
    elevation: 3,
  },

  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: "#FFF6EC",
    borderWidth: 1,
    borderColor: "#FDE5CC",
  },
  statusDotOuter: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: "rgba(234, 88, 12, 0.16)",
    alignItems: "center",
    justifyContent: "center",
  },
  statusDotInner: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.primary,
  },
  statusText: { color: COLORS.primary, fontWeight: "600" },

  etaContainer: { alignItems: "flex-end" },
  etaCaption: {
    color: COLORS.textMuted,
    fontSize: 10,
    letterSpacing: 0.6,
  },
  etaValue: {
    color: COLORS.text,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },

  restaurantRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  restaurantMeta: { flex: 1, minWidth: 0 },
  restaurantName: { color: COLORS.text, fontWeight: "600" },
  itemsSummary: { color: COLORS.textMuted, marginTop: 3 },
  priceBadge: {
    flexShrink: 0,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: "#F9FAFB",
  },
  priceText: {
    color: COLORS.text,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },

  courierRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 6,
    borderRadius: 16,
    backgroundColor: "#FAFAFA",
    borderWidth: 1,
    borderColor: "#F0F0F2",
  },
  courierAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#FFF6EC",
    alignItems: "center",
    justifyContent: "center",
  },
  courierInfo: { flex: 1, minWidth: 0 },
  courierName: { color: COLORS.text, fontWeight: "600" },
  courierActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    alignItems: "center",
    justifyContent: "center",
  },
  iconBtnPrimary: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "#FFF6EC",
    borderWidth: 1,
    borderColor: "#FDE5CC",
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
  ctaText: { color: "#FFFFFF", fontWeight: "700" },
});
