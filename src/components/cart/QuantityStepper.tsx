import AppText from "@/constants/apptext";
import { COLORS } from "@/constants/colors";
import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, TouchableOpacity, View } from "react-native";

type Size = "sm" | "md";

type Props = {
  value: number;
  onChange: (next: number) => void;
  min?: number;
  max?: number;
  size?: Size;
  disabled?: boolean;
};

const ICON: Record<Size, number> = { sm: 16, md: 22 };

export default function QuantityStepper({
  value,
  onChange,
  min = 1,
  max = 99,
  size = "md",
  disabled = false,
}: Props) {
  const canDec = !disabled && value > min;
  const canInc = !disabled && value < max;

  return (
    <View
      className="border border-gray-300 rounded-xl p-2 flex flex-row items-center justify-between"
      style={disabled && styles.disabled}
    >
      <TouchableOpacity
        onPress={() => onChange(Math.max(min, value - 1))}
        disabled={!canDec}
        activeOpacity={0.7}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel="Decrease quantity"
        accessibilityState={{ disabled: !canDec }}
      >
        <Ionicons
          name="remove"
          size={ICON[size]}
          color={canDec ? COLORS.text : "#D1D5DB"}
        />
      </TouchableOpacity>

      <AppText
        size="bonney"
        style={styles.value}
        accessibilityLabel={`Quantity ${value}`}
      >
        {value}
      </AppText>

      <TouchableOpacity
        onPress={() => onChange(Math.min(max, value + 1))}
        disabled={!canInc}
        activeOpacity={0.7}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel="Increase quantity"
        accessibilityState={{ disabled: !canInc }}
      >
        <Ionicons
          name="add"
          size={ICON[size]}
          color={canInc ? COLORS.text : "#D1D5DB"}
        />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  value: { minWidth: 28, textAlign: "center", color: COLORS.text },
  disabled: { opacity: 0.5 },
});
