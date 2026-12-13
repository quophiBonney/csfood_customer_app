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
  // line1 first, then city and region; fall back to the combined line.
  const place = [address.line1 || address.line, address.city, address.region]
    .filter((part, i, arr) => !!part && arr.indexOf(part) === i)
    .join(", ");

  return (
    <View style={styles.pill}>
      <View style={styles.body}>
        <AppText size="label" style={styles.caption}>
          Delivering to
        </AppText>
        <AppText size="label" numberOfLines={1} style={styles.title}>
          {place}
        </AppText>
      </View>

      <TouchableOpacity
        onPress={onPress}
        activeOpacity={0.8}
        hitSlop={10}
        style={styles.chevron}
        accessibilityRole="button"
        accessibilityLabel={`Change delivery address, currently ${address.label}${
          place ? `, ${place}` : ""
        }`}
      >
        <Ionicons name="chevron-down" size={20} color={COLORS.text} />
      </TouchableOpacity>
    </View>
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
