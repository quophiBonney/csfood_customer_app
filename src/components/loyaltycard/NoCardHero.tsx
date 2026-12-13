import AppText from "@/constants/apptext";
import { COLORS } from "@/constants/colors";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useEffect, useRef } from "react";
import {
  Animated,
  Easing,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import LoyaltyCardFace from "./LoyaltyCardFace";
import { CARD_PADDING, CARD_WIDTH, PALETTE } from "./theme";

const BENEFITS: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  text: string;
}[] = [
  {
    icon: "pricetag-outline",
    title: "A discount on every order",
    text: "The bigger your tier, the more you save.",
  },
  {
    icon: "star-outline",
    title: "Earn points",
    text: "Collected on paid orders, redeemable at checkout.",
  },
  {
    icon: "finger-print",
    title: "Protected by you",
    text: "Your fingerprint or Face ID secures the card.",
  },
];

export default function NoCardHero({ onGetCard }: { onGetCard: () => void }) {
  const float = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(float, {
          toValue: 1,
          duration: 2200,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(float, {
          toValue: 0,
          duration: 2200,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [float]);

  const translateY = float.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -8],
  });
  const rotate = float.interpolate({
    inputRange: [0, 1],
    outputRange: ["-4deg", "-2deg"],
  });
  const cardW = CARD_WIDTH * 0.82;

  return (
    <View style={styles.wrap}>
      <View style={styles.stage}>
        <View style={[styles.ghost, { width: cardW, height: cardW / 1.586 }]}>
          <LinearGradient
            colors={["#c7d2fe", "#e0e7ff"]}
            style={StyleSheet.absoluteFill}
          />
        </View>
        <Animated.View style={{ transform: [{ translateY }, { rotate }] }}>
          <LoyaltyCardFace
            width={cardW}
            tier={{ displayName: "Loyalty Card", discountPercent: 0 } as any}
            holder="Your name"
          />
        </Animated.View>
      </View>
      <View className="flex flex-row justify-between items-center px-6">
        <View>
          <AppText size="bonney">Pay less. Every order.</AppText>
          <AppText size="caption">Pick a tier, secure it with</AppText>
          <AppText size="caption">your biometric, pay once.</AppText>
        </View>
        <TouchableOpacity style={styles.getCardBtn} onPress={onGetCard}>
          <AppText size="label2" className="text-white">
            Get Card
          </AppText>
        </TouchableOpacity>
      </View>
      <View style={styles.list}>
        {BENEFITS.map((b) => (
          <View key={b.title} style={styles.item}>
            <View style={styles.icon}>
              <Ionicons name={b.icon} size={20} color={COLORS.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <AppText style={styles.itemTitle}>{b.title}</AppText>
              <AppText style={styles.itemText}>{b.text}</AppText>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: CARD_PADDING, gap: 16 },
  stage: {
    alignItems: "center",
    justifyContent: "center",
    height: (CARD_WIDTH * 0.82) / 1.586 + 36,
    marginTop: 6,
  },
  ghost: {
    position: "absolute",
    borderRadius: 20,
    overflow: "hidden",
    transform: [{ rotate: "6deg" }, { translateY: 10 }],
  },
  title: {
    fontSize: 26,
    fontWeight: "900",
    color: PALETTE.text,
    textAlign: "center",
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 14,
    color: PALETTE.subtext,
    textAlign: "center",
    lineHeight: 20,
    paddingHorizontal: 8,
  },
  list: {
    backgroundColor: PALETTE.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: PALETTE.border,
    padding: 16,
    marginRight: 13,
    marginLeft: 13,
    gap: 14,
  },
  item: { flexDirection: "row", alignItems: "center", gap: 12 },
  icon: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: COLORS.faded,
    alignItems: "center",
    justifyContent: "center",
  },
  itemTitle: { fontSize: 14, fontWeight: "700", color: PALETTE.text },
  itemText: {
    fontSize: 12,
    color: PALETTE.subtext,
    marginTop: 1,
    lineHeight: 17,
  },
  getCardBtn: {
    backgroundColor: COLORS.primary,
    width: 90,
    justifyContent: "center",
    alignItems: "center",
    color: COLORS.white,
    padding: 12,
    borderRadius: 10,
  },
});
