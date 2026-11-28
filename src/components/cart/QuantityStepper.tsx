import AppText from "@/constants/apptext";
import { COLORS } from "@/constants/colors";
import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, TouchableOpacity, View } from "react-native";

type Size = "sm" | "md";

type QuantityStepperProps = {
  value: number;
  onChange: (next: number) => void;
  min?: number;
  max?: number;
  size?: Size;
};

const DIMENSIONS: Record<
  Size,
  { height: number; btn: number; icon: number; minWidth: number }
> = {
  sm: { height: 34, btn: 26, icon: 16, minWidth: 100 },
  md: { height: 50, btn: 36, icon: 22, minWidth: 140 },
};

export default function QuantityStepper({
  value,
  onChange,
  min = 1,
  max = 99,
  size = "md",
}: QuantityStepperProps) {
  const dim = DIMENSIONS[size];
  const canDec = value > min;
  const canInc = value < max;

  const dec = () => canDec && onChange(Math.max(min, value - 1));
  const inc = () => canInc && onChange(Math.min(max, value + 1));

  return (
    <View
      style={[
        styles.wrap,
        {
          height: dim.height,
          minWidth: dim.minWidth,
          borderRadius: dim.height / 4,
        },
      ]}
    >
      <TouchableOpacity
        onPress={dec}
        disabled={!canDec}
        activeOpacity={0.7}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel="Decrease quantity"
        accessibilityState={{ disabled: !canDec }}
        style={[styles.btn, { width: dim.btn, height: dim.btn }]}
      >
        <Ionicons
          name="remove"
          size={dim.icon}
          color={canDec ? COLORS.text : "#D1D5DB"}
        />
      </TouchableOpacity>

      <AppText size="bonney" style={styles.value}>
        {value}
      </AppText>

      <TouchableOpacity
        onPress={inc}
        disabled={!canInc}
        activeOpacity={0.7}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel="Increase quantity"
        accessibilityState={{ disabled: !canInc }}
        style={[styles.btn, { width: dim.btn, height: dim.btn }]}
      >
        <Ionicons
          name="add"
          size={dim.icon}
          color={canInc ? COLORS.text : "#D1D5DB"}
        />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    paddingHorizontal: 4,
  },
  btn: {
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 999,
  },
  value: {
    minWidth: 28,
    textAlign: "center",
    color: COLORS.text,
  },
});
