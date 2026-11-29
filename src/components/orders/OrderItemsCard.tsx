import { PerforationDivider } from "@/components/ui/PerforationDivider";
import { PriceRow } from "@/components/ui/PriceRow";
import { SectionCard } from "@/components/ui/SectionCard";
import AppText from "@/constants/apptext";
import { COLORS } from "@/constants/colors";
import { StyleSheet, View } from "react-native";
import Animated, { FadeInUp } from "react-native-reanimated";
import { Order } from "./types";

export function OrderItemsCard({ order }: { order: Order }) {
  const items = order.items ?? [];
  const count = items.reduce((s, i) => s + i.quantity, 0);
  const subtotal =
    items.reduce((s, i) => s + (i.price ?? 0) * i.quantity, 0) || order.total;
  const deliveryFee = (order as any).deliveryFee ?? 0;
  const serviceFee = (order as any).serviceFee ?? 0;
  const discount = (order as any).discount ?? 0;

  return (
    <Animated.View entering={FadeInUp.delay(120).duration(450)}>
      <SectionCard>
        <View style={s.head}>
          <AppText size="bonney" style={s.title}>
            Your order
          </AppText>
          <AppText size="label" style={{ color: COLORS.textMuted }}>
            {count} item{count !== 1 ? "s" : ""}
          </AppText>
        </View>

        {items.map((item, idx) => (
          <View key={`${item.name}-${idx}`} style={s.itemRow}>
            <View style={s.qtyBadge}>
              <AppText size="label" style={s.qtyText}>
                {item.quantity}×
              </AppText>
            </View>
            <View style={{ flex: 1 }}>
              <AppText
                size="bonney"
                numberOfLines={2}
                style={{ color: COLORS.text, fontWeight: "600" }}
              >
                {item.name}
              </AppText>
              {(item as any).notes ? (
                <AppText
                  size="label"
                  numberOfLines={1}
                  style={{ color: COLORS.textMuted, marginTop: 2 }}
                >
                  {(item as any).notes}
                </AppText>
              ) : null}
            </View>
            <AppText size="label" style={s.price}>
              GHS {((item.price ?? 0) * item.quantity).toFixed(2)}
            </AppText>
          </View>
        ))}

        <PerforationDivider />

        <PriceRow label="Subtotal" value={`GHS ${subtotal.toFixed(2)}`} muted />
        {deliveryFee > 0 && (
          <PriceRow
            label="Delivery fee"
            value={`GHS ${deliveryFee.toFixed(2)}`}
            muted
          />
        )}
        {serviceFee > 0 && (
          <PriceRow
            label="Service fee"
            value={`GHS ${serviceFee.toFixed(2)}`}
            muted
          />
        )}
        {discount > 0 && (
          <PriceRow
            label="Discount"
            value={`− GHS ${discount.toFixed(2)}`}
            muted
          />
        )}

        <View style={s.divider} />
        <PriceRow label="Total" value={`GHS ${order.total.toFixed(2)}`} bold />
      </SectionCard>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  head: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  title: { color: COLORS.text, fontWeight: "700" },
  itemRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    paddingVertical: 10,
  },
  qtyBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    backgroundColor: "#FFF7ED",
    minWidth: 32,
    alignItems: "center",
  },
  qtyText: { color: COLORS.primary, fontWeight: "700" },
  price: { color: COLORS.text, fontWeight: "600", marginTop: 2 },
  divider: { height: 1, backgroundColor: "#F1F2F4", marginVertical: 8 },
});
