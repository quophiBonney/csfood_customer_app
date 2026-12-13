import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useEffect, useRef } from "react";
import { Animated, Easing, StyleSheet, Text, View } from "react-native";
import { PALETTE } from "./theme";

type Props = {
  available: boolean | null;
  busy: boolean;
  enrolled: boolean;
  error: string | null;
};

export default function BiometricStep({
  available,
  busy,
  enrolled,
  error,
}: Props) {
  const state = enrolled
    ? "done"
    : available === false
      ? "off"
      : error
        ? "error"
        : "idle";
  const tone = {
    done: { c: PALETTE.success, bg: PALETTE.successSoft },
    off: { c: PALETTE.danger, bg: PALETTE.dangerSoft },
    error: { c: PALETTE.danger, bg: PALETTE.dangerSoft },
    idle: { c: PALETTE.primary, bg: PALETTE.primarySoft },
  }[state];

  const title = enrolled
    ? "Device linked"
    : available === false
      ? "Biometrics unavailable"
      : busy
        ? "Waiting for confirmation…"
        : "Link your fingerprint or Face ID";

  const body = enrolled
    ? "Your card is bound to this device. Continue to finish."
    : available === false
      ? "Turn on Face ID, Touch ID or fingerprint for this app in system settings, then come back."
      : "Required before payment, so only you can use your card.";

  return (
    <View style={{ gap: 14 }}>
      <View style={[styles.hero, { backgroundColor: tone.bg }]}>
        <View style={styles.ringWrap}>
          <Pulse color={tone.c} active={state === "idle"} />
          <View style={[styles.circle, { borderColor: tone.c }]}>
            <MaterialCommunityIcons
              name="fingerprint"
              size={58}
              color={tone.c}
            />
            {enrolled ? (
              <View style={styles.badge}>
                <Ionicons name="checkmark" size={16} color="#fff" />
              </View>
            ) : null}
          </View>
        </View>

        <Text style={styles.title}>{title}</Text>
        <Text style={styles.body}>{body}</Text>
        {error && !enrolled ? <Text style={styles.error}>{error}</Text> : null}
      </View>

      <View style={styles.trust}>
        <Trust
          icon="phone-portrait-outline"
          text="Your biometric never leaves this device."
        />
        <Trust
          icon="key-outline"
          text="Only a public key is stored, so cashiers can verify your card."
        />
        <Trust
          icon="shield-checkmark-outline"
          text="One-time setup. Takes a few seconds."
        />
      </View>
    </View>
  );
}

function Trust({
  icon,
  text,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  text: string;
}) {
  return (
    <View style={styles.trustRow}>
      <Ionicons name={icon} size={18} color={PALETTE.primary} />
      <Text style={styles.trustText}>{text}</Text>
    </View>
  );
}

function Pulse({ color, active }: { color: string; active: boolean }) {
  const v = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!active) {
      v.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.timing(v, {
        toValue: 1,
        duration: 1600,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [active, v]);

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        StyleSheet.absoluteFill,
        {
          borderRadius: 999,
          backgroundColor: color,
          opacity: v.interpolate({
            inputRange: [0, 1],
            outputRange: [0.35, 0],
          }),
          transform: [
            {
              scale: v.interpolate({
                inputRange: [0, 1],
                outputRange: [1, 1.7],
              }),
            },
          ],
        },
      ]}
    />
  );
}

const styles = StyleSheet.create({
  hero: {
    borderRadius: 24,
    paddingVertical: 28,
    paddingHorizontal: 20,
    alignItems: "center",
  },
  ringWrap: {
    width: 112,
    height: 112,
    alignItems: "center",
    justifyContent: "center",
  },
  circle: {
    width: 112,
    height: 112,
    borderRadius: 56,
    backgroundColor: "#fff",
    borderWidth: 3,
    alignItems: "center",
    justifyContent: "center",
  },
  badge: {
    position: "absolute",
    right: -4,
    bottom: -4,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: PALETTE.success,
    borderWidth: 3,
    borderColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 18,
    fontWeight: "800",
    color: PALETTE.text,
    marginTop: 20,
    textAlign: "center",
  },
  body: {
    fontSize: 13,
    color: PALETTE.subtext,
    marginTop: 6,
    textAlign: "center",
    lineHeight: 19,
  },
  error: {
    fontSize: 12,
    color: PALETTE.danger,
    marginTop: 10,
    textAlign: "center",
  },
  trust: {
    backgroundColor: PALETTE.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: PALETTE.border,
    padding: 16,
    gap: 12,
  },
  trustRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  trustText: { flex: 1, fontSize: 12, color: PALETTE.subtext, lineHeight: 17 },
});
