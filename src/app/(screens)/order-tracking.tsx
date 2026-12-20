//screens/order-tracking
import OrderTrackingScreen from "@/components/orders/OrderTracking";
import { OrderStatus } from "@/components/orders/types";
import AppText from "@/constants/apptext";
import { COLORS } from "@/constants/colors";
import { useOrder } from "@/hooks/useOrder";
import { Href, router, useLocalSearchParams } from "expo-router";
import { ActivityIndicator, Share, StyleSheet, View } from "react-native";

const DEV_STATUSES: OrderStatus[] = [
  "confirmed",
  "preparing",
  "picked_up",
  "on_the_way",
  "delivered",
];

export default function OrderTrackingRoute() {
  const { orderId } = useLocalSearchParams<{ orderId: string }>();
  const { order, loading, error, setStatus } = useOrder(orderId);

  if (loading) {
    return (
      <View style={s.center}>
        <ActivityIndicator color={COLORS.primary} />
      </View>
    );
  }

  if (!order) {
    return (
      <View style={s.center}>
        <AppText
          size="bonney"
          style={{ color: COLORS.text, fontWeight: "700" }}
        >
          Order not found
        </AppText>
        <AppText
          size="label"
          style={{ color: COLORS.textMuted, marginTop: 6, textAlign: "center" }}
        >
          orderId: {orderId ?? "missing"}
          {error ? `\n${error}` : ""}
        </AppText>
      </View>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      <OrderTrackingScreen
        order={order}
        onBack={() => router.back()}
        onCallCourier={
          () => console.log(order.courier)
          // order.courier?.phone && Linking.openURL(`tel:${order.courier.phone}`)
        }
        onChatCourier={() => router.push(`/chat/${order.id}` as Href)}
        onSupport={() => router.push(`/support/${order.id}` as Href)}
        onShare={() =>
          Share.share({
            message: `Track my order #${order.orderNumber ?? order.id}`,
          })
        }
      />
    </View>
  );
}

const s = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    backgroundColor: "#F7F8FA",
  },
  devBar: {
    position: "absolute",
    top: 190,
    left: 0,
    right: 0,
  },
  devChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.92)",
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  devChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
});
