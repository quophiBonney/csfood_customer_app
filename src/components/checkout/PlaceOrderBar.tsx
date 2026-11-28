import AppText from "@/constants/apptext";
import { COLORS } from "@/constants/colors";
import {
  ActivityIndicator,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type Props = {
  total: number;
  label?: string; // "Place order"
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
};

export default function PlaceOrderBar({
  total,
  label = "Place order",
  onPress,
  loading,
  disabled,
}: Props) {
  const insets = useSafeAreaInsets();
  const isDisabled = disabled || loading;

  return (
    <View style={[styles.bar, { paddingBottom: insets.bottom + 12 }]}>
      <View>
        <AppText size="label" style={{ color: COLORS.textMuted }}>
          Total
        </AppText>
        <AppText size="title" style={{ color: COLORS.text }}>
          GHS {total.toFixed(2)}
        </AppText>
      </View>

      <TouchableOpacity
        onPress={onPress}
        disabled={isDisabled}
        activeOpacity={0.85}
        style={[styles.cta, isDisabled && { opacity: 0.5 }]}
        accessibilityRole="button"
        accessibilityLabel={label}
      >
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <AppText size="bonney" style={styles.ctaText}>
            {label}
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
    paddingTop: 12,
    gap: 12,
    backgroundColor: "#fff",
    borderTopWidth: 1,
    borderTopColor: "#F3F4F6",
  },
  cta: {
    flex: 1,
    height: 50,
    borderRadius: 14,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 12,
  },
  ctaText: { color: "#fff", fontWeight: "700" },
});
