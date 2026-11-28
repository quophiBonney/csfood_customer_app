import AppText from "@/constants/apptext";
import { COLORS } from "@/constants/colors";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type Props = {
  total: number;
  itemCount: number;
  onPress: () => void;
  disabled?: boolean;
};

export default function CartCheckoutBar({
  total,
  itemCount,
  onPress,
  disabled,
}: Props) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.bar, { paddingBottom: insets.bottom + 12 }]}>
      <View>
        <AppText size="label" style={styles.caption}>
          {itemCount} {itemCount === 1 ? "item" : "items"}
        </AppText>
        <AppText size="title" style={{ color: COLORS.text }}>
          GHS {total.toFixed(2)}
        </AppText>
      </View>

      <TouchableOpacity
        onPress={onPress}
        disabled={disabled}
        activeOpacity={0.85}
        style={[styles.cta, disabled && styles.ctaDisabled]}
        accessibilityRole="button"
        accessibilityLabel="Go to checkout"
      >
        <AppText size="bonney" style={styles.ctaText}>
          Go to checkout
        </AppText>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: -30,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 12,
    gap: 12,
    backgroundColor: "#fff",
    borderTopWidth: 1,
    borderTopColor: "#F3F4F6",
  },
  caption: { color: COLORS.textMuted },
  cta: {
    flex: 1,
    height: 45,
    borderRadius: 14,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 12,
  },
  ctaDisabled: { opacity: 0.5 },
  ctaText: { color: "#fff", fontWeight: "700" },
});
