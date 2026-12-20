import AppText from "@/constants/apptext";
import { COLORS } from "@/constants/colors";
import type { LoyaltyTier, TierSnapshot } from "@/store/slices/loyaltySlice";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { memo, useCallback, useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { CARD_WIDTH, fmtExpiryShort, groupBy4, MONO } from "./theme";

type Props = {
  tier?: TierSnapshot | LoyaltyTier | null;
  holder?: string;
  /** Masked number from the backend (used only if the full number is missing). */
  number?: string | null;
  /** Full card number. Always shown, never masked. */
  fullNumber?: string | null;
  expiry?: string | Date | null;
  status?: string | null;
  width?: number;
};

function LoyaltyCardFace({
  tier,
  holder,
  number,
  fullNumber,
  expiry,
  width = CARD_WIDTH,
}: Props) {
  const design: any = tier?.design ?? {};
  const primary = COLORS.primary;
  const secondary = design.secondaryColor || "#1e1b4b";
  const ink = design.textColor || "#ffffff";

  const s = Math.min(1, width / CARD_WIDTH);
  const f = (n: number) => Math.round(n * s * 10) / 10;

  // Always prefer the full number; only fall back to the backend value
  // when a full number is not available.
  const digits = String(fullNumber ?? "").replace(/\D/g, "");
  const hasFull = digits.length >= 8;
  const shown = hasFull ? groupBy4(digits) : (number ?? "•••• •••• •••• ••••");

  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(t);
  }, [copied]);

  const copy = useCallback(async () => {
    const value = hasFull ? digits : String(number ?? "");
    await Clipboard.setStringAsync(value);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setCopied(true);
  }, [digits, number, hasFull]);

  return (
    <View
      style={{
        borderRadius: 20,
        overflow: "hidden",
        shadowColor: primary,
        shadowOffset: { width: 0, height: 12 },
        shadowOpacity: 0.35,
        shadowRadius: 20,
        elevation: 12,
      }}
    >
      <LinearGradient
        colors={[primary, secondary]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <View
        style={[
          styles.circle,
          { right: -60, top: -70, width: 200, height: 200, opacity: 0.09 },
        ]}
      />
      <View
        style={[
          styles.circle,
          { right: 30, bottom: -80, width: 170, height: 170, opacity: 0.06 },
        ]}
      />
      <LinearGradient
        colors={["transparent", "rgba(240, 90, 40, 0.25)", "transparent"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0.6 }}
        style={[StyleSheet.absoluteFill, { opacity: 0.55 }]}
      />

      <View
        style={{ flex: 1, padding: f(20), justifyContent: "space-between" }}
      >
        {/* Chip + contactless */}
        <View style={styles.between}>
          <LinearGradient
            colors={["#fde68a", "#d4a017", "#fbbf24"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{
              width: f(42),
              height: f(30),
              borderRadius: 6,
              borderWidth: 1,
              borderColor: "rgba(0,0,0,0.22)",
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-evenly",
              paddingHorizontal: 4,
            }}
          >
            {["60%", "80%", "60%"].map((h, i) => (
              <View
                key={i}
                style={{
                  width: 1,
                  height: h as any,
                  backgroundColor: "rgba(0,0,0,0.35)",
                }}
              />
            ))}
          </LinearGradient>
          <MaterialCommunityIcons
            name="contactless-payment"
            size={f(26)}
            color={ink}
            style={{ opacity: 0.85, transform: [{ rotate: "90deg" }] }}
          />
        </View>

        {/* Full number + copy button */}
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <AppText
            numberOfLines={1}
            adjustsFontSizeToFit
            style={{
              flex: 1,
              color: ink,
              fontFamily: MONO,
              fontSize: f(18),
              letterSpacing: 1.4,
            }}
          >
            {shown}
          </AppText>
          <Pressable
            onPress={copy}
            hitSlop={8}
            style={styles.copyBtn}
            accessibilityRole="button"
            accessibilityLabel="Copy card number"
          >
            <Ionicons
              name={copied ? "checkmark" : "copy-outline"}
              size={f(14)}
              color={ink}
            />
            <AppText style={{ color: ink, fontSize: f(11), fontWeight: "700" }}>
              {copied ? "Copied" : "Copy"}
            </AppText>
          </Pressable>
        </View>

        {/* Holder + expiry */}
        <View style={[styles.between, { alignItems: "flex-end", gap: 10 }]}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <AppText
              style={{
                color: ink,
                opacity: 0.7,
                fontSize: f(9),
                letterSpacing: 1.4,
                fontWeight: "600",
              }}
            >
              CARD HOLDER
            </AppText>
            <Text
              numberOfLines={1}
              style={{
                color: ink,
                fontWeight: "700",
                fontSize: f(14),
                marginTop: 2,
                letterSpacing: 0.4,
              }}
            >
              {(holder || "Cardholder Name").toUpperCase()}
            </Text>
          </View>
          <View style={{ alignItems: "flex-end" }}>
            <Text
              style={{
                color: ink,
                opacity: 0.7,
                fontSize: f(9),
                letterSpacing: 1.4,
                fontWeight: "600",
              }}
            >
              VALID THRU
            </Text>
            <Text
              style={{
                color: ink,
                fontFamily: MONO,
                fontWeight: "700",
                fontSize: f(15),
                marginTop: 2,
              }}
            >
              {fmtExpiryShort(expiry)}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}

export default memo(LoyaltyCardFace);

const styles = StyleSheet.create({
  circle: { position: "absolute", borderRadius: 999, backgroundColor: "#fff" },
  between: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
  },
  copyBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.18)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.25)",
  },
});
