import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import {
  ActivityIndicator,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from "react-native";
import { MONO, PALETTE } from "./theme";

type Icon = keyof typeof Ionicons.glyphMap;

/* ── Button ─────────────────────────────────────────────── */

const VARIANTS = {
  primary: { bg: PALETTE.primary, fg: "#fff", border: "transparent" },
  secondary: { bg: PALETTE.surface, fg: PALETTE.text, border: "#e2e8f0" },
  soft: { bg: PALETTE.primarySoft, fg: PALETTE.primary, border: "transparent" },
  ghost: { bg: "transparent", fg: PALETTE.subtext, border: "transparent" },
} as const;

type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: keyof typeof VARIANTS;
  icon?: Icon;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function Button({
  label,
  onPress,
  variant = "primary",
  icon,
  loading,
  disabled,
  style,
}: ButtonProps) {
  const v = VARIANTS[variant];
  const off = disabled || loading;
  return (
    <Pressable
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress();
      }}
      disabled={off}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!off, busy: !!loading }}
      style={({ pressed }) => [
        styles.btn,
        {
          backgroundColor: v.bg,
          borderColor: v.border,
          opacity: off ? 0.45 : 1,
          transform: [{ scale: pressed ? 0.98 : 1 }],
        },
        variant === "primary" && styles.btnShadow,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={v.fg} />
      ) : (
        <>
          {icon ? <Ionicons name={icon} size={18} color={v.fg} /> : null}
          <Text style={[styles.btnText, { color: v.fg }]}>{label}</Text>
        </>
      )}
    </Pressable>
  );
}

/* ── ActionRow (plain list row that opens something) ─────── */

export function ActionRow({
  icon,
  title,
  subtitle,
  trailing,
  tint = PALETTE.primary,
  onPress,
}: {
  icon: Icon;
  title: string;
  subtitle?: string;
  trailing?: string;
  tint?: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.row, { opacity: pressed ? 0.85 : 1 }]}
    >
      <View style={[styles.rowIcon, { backgroundColor: `${tint}18` }]}>
        <Ionicons name={icon} size={20} color={tint} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.rowTitle}>{title}</Text>
        {subtitle ? <Text style={styles.rowSub}>{subtitle}</Text> : null}
      </View>
      {trailing ? <Text style={styles.rowTrailing}>{trailing}</Text> : null}
      <Ionicons name="chevron-forward" size={18} color="#94a3b8" />
    </Pressable>
  );
}

/* ── GradientCta (upgrade / renew) ───────────────────────── */

export function GradientCta({
  colors,
  icon,
  title,
  subtitle,
  onPress,
}: {
  colors: readonly [string, string];
  icon: Icon;
  title: string;
  subtitle: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress();
      }}
      accessibilityRole="button"
      style={({ pressed }) => ({ transform: [{ scale: pressed ? 0.985 : 1 }] })}
    >
      <LinearGradient
        colors={colors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.cta}
      >
        <View style={styles.ctaDeco} />
        <View style={styles.ctaIcon}>
          <Ionicons name={icon} size={20} color="#fff" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.ctaTitle}>{title}</Text>
          <Text style={styles.ctaSub}>{subtitle}</Text>
        </View>
        <View style={styles.ctaArrow}>
          <Ionicons name="arrow-forward" size={16} color={colors[0]} />
        </View>
      </LinearGradient>
    </Pressable>
  );
}

/* ── Table (label / value rows) ──────────────────────────── */

export type TableRow = {
  label: string;
  value: string;
  hint?: string;
  hintTone?: "danger" | "warning";
  badgeColor?: string;
  mono?: boolean;
  strong?: boolean;
};

export function Table({ rows }: { rows: TableRow[] }) {
  return (
    <View style={styles.table}>
      {rows.map((r, i) => (
        <View
          key={r.label}
          style={[styles.tr, i === rows.length - 1 && styles.trLast]}
        >
          <Text style={styles.tdLabel}>{r.label}</Text>
          <View style={{ alignItems: "flex-end", flexShrink: 1 }}>
            {r.badgeColor ? (
              <View
                style={[styles.badge, { backgroundColor: `${r.badgeColor}22` }]}
              >
                <Text style={[styles.badgeText, { color: r.badgeColor }]}>
                  {r.value}
                </Text>
              </View>
            ) : (
              <Text
                numberOfLines={1}
                style={[
                  styles.tdValue,
                  r.strong && styles.tdStrong,
                  r.mono && { fontFamily: MONO },
                ]}
              >
                {r.value}
              </Text>
            )}
            {r.hint ? (
              <Text
                style={[
                  styles.hint,
                  {
                    color:
                      r.hintTone === "danger"
                        ? PALETTE.danger
                        : PALETTE.warning,
                  },
                ]}
              >
                {r.hint}
              </Text>
            ) : null}
          </View>
        </View>
      ))}
    </View>
  );
}

export function SectionLabel({ children }: { children: string }) {
  return <Text style={styles.sectionLabel}>{children}</Text>;
}

const styles = StyleSheet.create({
  btn: {
    minHeight: 54,
    paddingHorizontal: 20,
    borderRadius: 16,
    borderWidth: 1.5,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  btnShadow: {
    shadowColor: PALETTE.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.28,
    shadowRadius: 12,
    elevation: 5,
  },
  btnText: { fontSize: 15, fontWeight: "800", letterSpacing: 0.2 },

  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: PALETTE.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: PALETTE.border,
    padding: 14,
  },
  rowIcon: {
    width: 42,
    height: 42,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
  },
  rowTitle: { fontSize: 15, fontWeight: "700", color: PALETTE.text },
  rowSub: { fontSize: 12, color: PALETTE.subtext, marginTop: 2 },
  rowTrailing: { fontSize: 14, fontWeight: "800", color: PALETTE.text },

  cta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 16,
    borderRadius: 20,
    overflow: "hidden",
  },
  ctaDeco: {
    position: "absolute",
    right: -30,
    top: -40,
    width: 130,
    height: 130,
    borderRadius: 65,
    backgroundColor: "rgba(255,255,255,0.12)",
  },
  ctaIcon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  ctaTitle: { color: "#fff", fontSize: 16, fontWeight: "800" },
  ctaSub: { color: "#fff", opacity: 0.85, fontSize: 12, marginTop: 2 },
  ctaArrow: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
  },

  table: {
    backgroundColor: PALETTE.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: PALETTE.border,
    paddingHorizontal: 16,
  },
  tr: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
    paddingVertical: 13,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#e2e8f0",
  },
  trLast: { borderBottomWidth: 0 },
  tdLabel: { fontSize: 13, color: PALETTE.subtext },
  tdValue: { fontSize: 13, fontWeight: "600", color: PALETTE.text },
  tdStrong: { fontSize: 15, fontWeight: "800" },
  badge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 10 },
  badgeText: {
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  hint: { fontSize: 11, marginTop: 2, fontWeight: "600" },

  sectionLabel: {
    fontSize: 11,
    fontWeight: "800",
    color: PALETTE.subtext,
    letterSpacing: 1.4,
    textTransform: "uppercase",
    marginBottom: 10,
  },
});
