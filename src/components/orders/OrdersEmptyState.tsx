import AppText from "@/constants/apptext";
import { COLORS } from "@/constants/colors";
import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, TouchableOpacity, View } from "react-native";

type Props = {
  title: string;
  subtitle: string;
  ctaLabel: string;
  onCta: () => void;
  icon?: keyof typeof Ionicons.glyphMap;
};

export default function OrdersEmptyState({
  title,
  subtitle,
  ctaLabel,
  onCta,
  icon = "receipt-outline",
}: Props) {
  return (
    <View style={styles.wrap}>
      <View style={styles.iconWrap}>
        <Ionicons name={icon} size={44} color={COLORS.primary} />
      </View>
      <AppText size="header2" style={styles.title}>
        {title}
      </AppText>
      <AppText size="body" style={styles.subtitle}>
        {subtitle}
      </AppText>
      <TouchableOpacity
        onPress={onCta}
        activeOpacity={0.85}
        style={styles.btn}
        accessibilityRole="button"
      >
        <AppText size="bonney" style={styles.btnText}>
          {ctaLabel}
        </AppText>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: "center", paddingVertical: 60, paddingHorizontal: 32 },
  iconWrap: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: "#FFF7ED",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
  },
  title: { color: COLORS.text, textAlign: "center" },
  subtitle: {
    color: COLORS.textMuted,
    textAlign: "center",
    marginTop: 6,
    marginBottom: 24,
  },
  btn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 24,
    height: 48,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  btnText: { color: "#fff", fontWeight: "700" },
});
