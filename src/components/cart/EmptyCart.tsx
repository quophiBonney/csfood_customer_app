import AppText from "@/constants/apptext";
import { COLORS } from "@/constants/colors";
import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, TouchableOpacity, View } from "react-native";

type Props = {
  onStartShopping: () => void;
};

export default function EmptyCart({ onStartShopping }: Props) {
  return (
    <View style={styles.wrap}>
      <View style={styles.iconWrap}>
        <Ionicons name="cart-outline" size={48} color={COLORS.primary} />
      </View>

      <AppText size="header2" style={styles.title}>
        Your cart is empty
      </AppText>
      <AppText size="body" style={styles.subtitle}>
        Add items from a restaurant to start your order.
      </AppText>

      <TouchableOpacity
        onPress={onStartShopping}
        activeOpacity={0.85}
        style={styles.btn}
        accessibilityRole="button"
      >
        <AppText size="bonney" style={styles.btnText}>
          Browse restaurants
        </AppText>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
    paddingVertical: 60,
  },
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
