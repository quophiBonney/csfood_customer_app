import type { LoyaltyTier } from "@/store/slices/loyaltySlice";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { memo } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { fmtMoney } from "./theme";

type Props = {
  tier: LoyaltyTier;
  selected: boolean;
  current?: boolean;
  disabled?: boolean;
  onPress: () => void;
};

function TierOption({ tier, selected, current, disabled, onPress }: Props) {
  const primary = tier.design?.primaryColor || "#4f46e5";
  const secondary = tier.design?.secondaryColor || "#1e1b4b";
  const fee = Number(tier.registrationFeeMinor ?? 0);

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="radio"
      accessibilityState={{ selected, disabled: !!disabled }}
      style={({ pressed }) => ({
        opacity: disabled ? 0.5 : 1,
        transform: [{ scale: pressed ? 0.985 : 1 }],
      })}
    >
      <View style={[styles.ring, selected && { borderColor: primary }]}>
        <LinearGradient
          colors={[primary, secondary]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.tile}
        >
          <View style={styles.deco} />

          <View style={styles.top}>
            <View style={{ flex: 1, gap: 6 }}>
              <Text style={styles.name} numberOfLines={1}>
                {tier.displayName}
              </Text>
              {current ? (
                <View style={styles.pill}>
                  <Text style={styles.pillText}>CURRENT</Text>
                </View>
              ) : null}
            </View>
            <View style={{ alignItems: "flex-end" }}>
              <Text style={styles.pct}>{tier.discountPercent ?? 0}%</Text>
              <Text style={styles.off}>OFF EVERY ORDER</Text>
            </View>
          </View>

          <View style={styles.meta}>
            <Chip
              icon="pricetag-outline"
              text={fee > 0 ? `Joining ${fmtMoney(fee)}` : "Free to join"}
            />
            <Chip
              icon="time-outline"
              text={
                tier.validityMonths
                  ? `${tier.validityMonths} months`
                  : "Lifetime"
              }
            />
          </View>

          {selected ? (
            <View style={styles.check}>
              <Ionicons name="checkmark" size={16} color={primary} />
            </View>
          ) : null}
        </LinearGradient>
      </View>
    </Pressable>
  );
}

function Chip({
  icon,
  text,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  text: string;
}) {
  return (
    <View style={styles.chip}>
      <Ionicons name={icon} size={12} color="#fff" />
      <Text style={styles.chipText}>{text}</Text>
    </View>
  );
}

export default memo(TierOption);

const styles = StyleSheet.create({
  ring: {
    borderRadius: 24,
    borderWidth: 2.5,
    borderColor: "transparent",
    padding: 3,
  },
  tile: { borderRadius: 20, padding: 16, overflow: "hidden", gap: 14 },
  deco: {
    position: "absolute",
    right: -40,
    top: -50,
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: "rgba(255,255,255,0.1)",
  },
  top: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  name: { color: "#fff", fontSize: 18, fontWeight: "800" },
  pct: { color: "#fff", fontSize: 34, fontWeight: "900", letterSpacing: -1 },
  off: {
    color: "#fff",
    opacity: 0.85,
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 1.2,
    marginTop: -2,
  },
  pill: {
    alignSelf: "flex-start",
    backgroundColor: "rgba(255,255,255,0.25)",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  pillText: {
    color: "#fff",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1,
  },
  meta: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(255,255,255,0.18)",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  chipText: { color: "#fff", fontSize: 11, fontWeight: "600" },
  check: {
    position: "absolute",
    right: 12,
    bottom: 12,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
  },
});
