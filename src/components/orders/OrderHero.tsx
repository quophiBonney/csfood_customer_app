import { StatusPill } from "@/components/ui/StatusPill";
import AppText from "@/constants/apptext";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useState } from "react";
import { ImageBackground, Pressable, StyleSheet, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { Order } from "./types";

export function OrderHero({ order }: { order: Order }) {
  const [copied, setCopied] = useState(false);
  const orderNumber = (order as any).orderNumber ?? "—";

  const copy = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
      () => {},
    );
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <Animated.View entering={FadeInDown.duration(450)} style={s.wrap}>
      <ImageBackground
        source={order.restaurant.image}
        style={s.image}
        imageStyle={{ borderRadius: 20 }}
      >
        <View style={s.overlay} />
        <View style={s.content}>
          <StatusPill status={order.status} />
          <View>
            <AppText size="header2" numberOfLines={1} style={s.title}>
              {order.restaurant.name}
            </AppText>
            <Pressable
              onPress={copy}
              style={s.numRow}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel="Copy order number"
            >
              <AppText size="label" style={s.numText}>
                Order #{orderNumber}
              </AppText>
              <Ionicons
                name={copied ? "checkmark-circle" : "copy-outline"}
                size={14}
                color={copied ? "#10B981" : "rgba(255,255,255,0.85)"}
              />
            </Pressable>
          </View>
        </View>
      </ImageBackground>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  wrap: { borderRadius: 20, overflow: "hidden", marginTop: 4 },
  image: { height: 200, justifyContent: "flex-end" },
  overlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(17,24,39,0.55)",
    borderRadius: 20,
  },
  content: { padding: 18, gap: 12 },
  title: { color: "#fff", fontWeight: "800" },
  numRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 4 },
  numText: { color: "rgba(255,255,255,0.85)" },
});
