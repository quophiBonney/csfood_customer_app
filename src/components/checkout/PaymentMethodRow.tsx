import AppText from "@/constants/apptext";
import { COLORS } from "@/constants/colors";
import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, TouchableOpacity, View } from "react-native";

export type PaymentMethod = {
  id: string; // "card" | "cash" | "wallet"
  label: string; // "Visa •••• 4242"
  icon: keyof typeof Ionicons.glyphMap;
};

type Props = {
  methods: PaymentMethod[];
  selectedId: string;
  onSelect: (id: string) => void;
};

export default function PaymentMethodRow({
  methods,
  selectedId,
  onSelect,
}: Props) {
  return (
    <View style={{ gap: 8 }}>
      {methods.map((m) => {
        const active = m.id === selectedId;
        return (
          <TouchableOpacity
            key={m.id}
            onPress={() => onSelect(m.id)}
            activeOpacity={0.85}
            style={[styles.row, active && styles.rowActive]}
            accessibilityRole="radio"
            accessibilityState={{ selected: active }}
          >
            <View style={styles.iconWrap}>
              <Ionicons name={m.icon} size={20} color={COLORS.text} />
            </View>
            <AppText size="body" style={styles.label} numberOfLines={1}>
              {m.label}
            </AppText>
            <View style={[styles.radio, active && styles.radioActive]}>
              {active && <View style={styles.radioDot} />}
            </View>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 12,
    height: 52,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  rowActive: {
    borderColor: COLORS.primary,
    backgroundColor: "#FFF7ED",
  },
  iconWrap: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F9FAFB",
  },
  label: { flex: 1, color: COLORS.text },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: "#D1D5DB",
    alignItems: "center",
    justifyContent: "center",
  },
  radioActive: { borderColor: COLORS.primary },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: COLORS.primary,
  },
});
