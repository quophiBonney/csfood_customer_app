import { OrderHero } from "@/components/orders/OrderHero";
import { Order } from "@/components/orders/types";
import { IconButton } from "@/components/ui/IconButton";
import { InfoCard } from "@/components/ui/InfoCard";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { SectionCard } from "@/components/ui/SectionCard";
import { StarRating } from "@/components/ui/StarRating";
import AppText from "@/constants/apptext";
import { COLORS } from "@/constants/colors";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import Animated, { FadeInUp } from "react-native-reanimated";

type Props = {
  order: Order;
  onBack?: () => void;
  onReorder?: () => void;
  onSupport?: () => void;
  onShare?: () => void;
};

export default function OrderDetailsScreen({
  order,
  onBack,
  onReorder,
  onSupport,
  onShare,
}: Props) {
  const [rating, setRating] = useState<number>((order as any).rating ?? 0);
  const isDelivered = order.status === "delivered";
  const itemsCount = (order.items ?? []).reduce((s, i) => s + i.quantity, 0);

  const rate = (n: number) => {
    setRating(n);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
      () => {},
    );
  };

  return (
    <View style={s.root}>
      <View style={s.header}>
        <IconButton
          icon="chevron-back"
          onPress={onBack}
          accessibilityLabel="Go back"
        />
        <AppText
          size="bonney"
          style={{ color: COLORS.text, fontWeight: "700" }}
        >
          Order details
        </AppText>
        <IconButton
          icon="share-outline"
          onPress={onShare}
          accessibilityLabel="Share order"
        />
      </View>

      <ScrollView
        contentContainerStyle={s.scroll}
        showsVerticalScrollIndicator={false}
      >
        <OrderHero order={order} />

        <Animated.View entering={FadeInUp.delay(180).duration(450)}>
          <SectionCard style={{ gap: 12 }}>
            <AppText size="bonney" style={s.cardTitle}>
              Delivered to
            </AppText>
            <InfoCard
              icon="location-outline"
              title={(order as any).deliveryLabel ?? "Home"}
              subtitle={(order as any).deliveryAddress ?? "—"}
            />
          </SectionCard>
        </Animated.View>

        <Animated.View entering={FadeInUp.delay(240).duration(450)}>
          <SectionCard style={{ gap: 12 }}>
            <AppText size="bonney" style={s.cardTitle}>
              Payment
            </AppText>
            <InfoCard
              icon="card-outline"
              title={(order as any).paymentMethod ?? "Card"}
              subtitle={`Paid · GHS ${order.total.toFixed(2)}`}
              trailing={
                <View style={s.paidBadge}>
                  <Ionicons name="checkmark" size={12} color="#047857" />
                  <AppText
                    size="label"
                    style={{ color: "#047857", fontWeight: "700" }}
                  >
                    Paid
                  </AppText>
                </View>
              }
            />
          </SectionCard>
        </Animated.View>

        {isDelivered && (
          <Animated.View entering={FadeInUp.delay(300).duration(450)}>
            <SectionCard style={s.ratingCard}>
              <View style={{ flex: 1, gap: 2 }}>
                <AppText
                  size="bonney"
                  style={{ color: COLORS.text, fontWeight: "700" }}
                >
                  {rating > 0
                    ? "Thanks for your feedback!"
                    : "How was your order?"}
                </AppText>
                <AppText size="label" style={{ color: COLORS.textMuted }}>
                  {rating > 0
                    ? "It helps us and the restaurant improve"
                    : "Your rating helps us get better"}
                </AppText>
              </View>
              <View style={s.stars}>
                <StarRating value={rating} onChange={rate} />
              </View>
            </SectionCard>
          </Animated.View>
        )}

        <PrimaryButton
          icon="refresh"
          label={`Reorder · ${itemsCount} item${itemsCount !== 1 ? "s" : ""}`}
          onPress={onReorder}
        />

        <Pressable
          onPress={onSupport}
          style={s.support}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Get help with this order"
        >
          <Ionicons name="headset-outline" size={16} color={COLORS.textMuted} />
          <AppText size="label" style={{ color: COLORS.textMuted }}>
            Need help with this order?
          </AppText>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#FAFAF9" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingTop: 56,
    paddingBottom: 12,
  },
  scroll: { paddingHorizontal: 16, paddingBottom: 40, gap: 14 },
  cardTitle: { color: COLORS.text, fontWeight: "700" },
  paidBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: "#ECFDF5",
  },
  ratingCard: { backgroundColor: "#FFFDF7", borderColor: "#FEF3C7", gap: 14 },
  stars: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 6,
  },
  support: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 12,
  },
});
