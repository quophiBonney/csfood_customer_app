import AppText from "@/constants/apptext";
import { COLORS } from "@/constants/colors";
import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, TouchableOpacity, View } from "react-native";

export type DeliveryOption = "asap" | "scheduled";

type Props = {
  value: DeliveryOption;
  onChange: (next: DeliveryOption) => void;
  asapLabel?: string; // e.g. "ASAP (30–45 min)"
  scheduledLabel?: string;
};

export default function DeliveryTimeRow({
  value,
  onChange,
  asapLabel = "ASAP (30–45 min)",
  scheduledLabel = "Schedule for later",
}: Props) {
  return (
    <View style={styles.wrap}>
      <Option
        active={value === "asap"}
        icon="flash"
        label={asapLabel}
        onPress={() => onChange("asap")}
      />
      <Option
        active={value === "scheduled"}
        icon="calendar-outline"
        label={scheduledLabel}
        onPress={() => onChange("scheduled")}
      />
    </View>
  );
}

function Option({
  active,
  icon,
  label,
  onPress,
}: {
  active: boolean;
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.85}
      style={[styles.option, active && styles.optionActive]}
      accessibilityRole="radio"
      accessibilityState={{ selected: active }}
    >
      <Ionicons
        name={icon}
        size={18}
        color={active ? COLORS.primary : COLORS.textMuted}
      />
      <AppText
        size="label"
        style={{ color: active ? COLORS.text : COLORS.textMuted, flex: 1 }}
        numberOfLines={1}
      >
        {label}
      </AppText>
      <View style={[styles.radio, active && styles.radioActive]}>
        {active && <View style={styles.radioDot} />}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 8 },
  option: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 12,
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  optionActive: {
    borderColor: COLORS.primary,
    backgroundColor: "#FFF7ED",
  },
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
