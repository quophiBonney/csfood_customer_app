import AppText from "@/constants/apptext";
import { COLORS } from "@/constants/colors";
import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, TouchableOpacity, View } from "react-native";

export type Address = {
  id: string;
  label: string; // "Home", "Work", etc.
  line: string; // "12 Ring Road, Accra"
  instructions?: string; // "Blue gate, ring bell twice"
};

type Props = {
  address: Address;
  onChange: () => void;
};

const ICON_MAP: Record<string, keyof typeof Ionicons.glyphMap> = {
  home: "home",
  work: "briefcase",
  other: "location",
};

export default function AddressCard({ address, onChange }: Props) {
  const icon = ICON_MAP[address.label.toLowerCase()] ?? "location";

  return (
    <View style={styles.row}>
      <View style={styles.iconWrap}>
        <Ionicons name={icon} size={20} color={COLORS.primary} />
      </View>

      <View style={styles.body}>
        <AppText size="bonney" numberOfLines={1} style={styles.label}>
          {address.label}
        </AppText>
        <AppText size="label" numberOfLines={2} style={styles.line}>
          {address.line}
        </AppText>
        {address.instructions ? (
          <AppText size="label" numberOfLines={1} style={styles.instr}>
            {address.instructions}
          </AppText>
        ) : null}
      </View>

      <TouchableOpacity
        onPress={onChange}
        activeOpacity={0.7}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel="Change address"
      >
        <AppText size="label" style={{ color: COLORS.primary }}>
          Change
        </AppText>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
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
  label: { color: COLORS.text },
  line: { color: COLORS.textMuted, marginTop: 2 },
  instr: { color: COLORS.textMuted, fontStyle: "italic", marginTop: 2 },
});
