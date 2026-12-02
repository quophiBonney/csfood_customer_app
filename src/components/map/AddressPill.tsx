import AppText from "@/constants/apptext";
import { COLORS } from "@/constants/colors";
import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import type { DeliveryAddress } from "./types";

type Props = {
  address: DeliveryAddress;
  onPress: () => void;
};

export default function AddressPill({ address, onPress }: Props) {
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.9}
      style={styles.pill}
      accessibilityRole="button"
      accessibilityLabel={`Change delivery address, currently ${address.label}, ${address.line}`}
    >
      <View style={styles.body}>
        <AppText size="label" style={styles.caption}>
          Delivering to
        </AppText>
        <AppText size="label" numberOfLines={1} style={styles.title}>
          {address.label} — {address.line}
        </AppText>
      </View>

      <View style={styles.chevron}>
        <Ionicons name="chevron-down" size={20} color={COLORS.text} />
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#FFF7ED",
    alignItems: "center",
    justifyContent: "center",
  },
  body: { flex: 1 },
  caption: { color: COLORS.textMuted },
  title: { color: COLORS.text, marginTop: 1 },
  chevron: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#F9FAFB",
    alignItems: "center",
    justifyContent: "center",
  },
});
