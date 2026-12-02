import AppText from "@/constants/apptext";
import { COLORS } from "@/constants/colors";
import { formatPrice } from "@/store/slices/menuSlice";
import {
  ActivityIndicator,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type Props = {
  totalMinor: number;
  itemCount: number;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
};

export default function CartCheckoutBar({
  totalMinor,
  itemCount,
  onPress,
  disabled,
  loading,
}: Props) {
  const insets = useSafeAreaInsets();
  const off = disabled || loading || itemCount === 0;

  return (
    <View style={[styles.bar, { paddingBottom: insets.bottom + 12 }]}>
      <View>
        <AppText size="label" style={styles.caption}>
          {itemCount} {itemCount === 1 ? "item" : "items"}
        </AppText>
        <AppText size="title" style={{ color: COLORS.text }}>
          {formatPrice(totalMinor)}
        </AppText>
      </View>

      <TouchableOpacity
        onPress={onPress}
        disabled={off}
        activeOpacity={0.85}
        style={[styles.cta, off && styles.ctaDisabled]}
        accessibilityRole="button"
        accessibilityLabel="Go to checkout"
        accessibilityState={{ disabled: off, busy: !!loading }}
      >
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <AppText size="bonney" style={styles.ctaText}>
            Go to checkout
          </AppText>
        )}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 16,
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
