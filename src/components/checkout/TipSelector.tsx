import AppText from "@/constants/apptext";
import { COLORS } from "@/constants/colors";
import { useState } from "react";
import { StyleSheet, TextInput, TouchableOpacity, View } from "react-native";

const PRESETS = [0, 5, 10, 15];

type Props = {
  value: number;
  onChange: (amount: number) => void;
};

export default function TipSelector({ value, onChange }: Props) {
  const [custom, setCustom] = useState(false);
  const [customInput, setCustomInput] = useState("");

  const handlePreset = (p: number) => {
    setCustom(false);
    setCustomInput("");
    onChange(p);
  };

  const handleCustom = (raw: string) => {
    const cleaned = raw.replace(/[^0-9.]/g, "");
    setCustomInput(cleaned);
    const n = parseFloat(cleaned);
    onChange(Number.isFinite(n) ? n : 0);
  };

  return (
    <View style={{ gap: 10 }}>
      <View style={styles.row}>
        {PRESETS.map((p) => {
          const active = !custom && value === p;
          return (
            <TouchableOpacity
              key={p}
              onPress={() => handlePreset(p)}
              activeOpacity={0.85}
              style={[styles.pill, active && styles.pillActive]}
              accessibilityRole="radio"
              accessibilityState={{ selected: active }}
            >
              <AppText
                size="label"
                style={{ color: active ? COLORS.primary : COLORS.text }}
              >
                {p === 0 ? "No tip" : `GHS ${p}`}
              </AppText>
            </TouchableOpacity>
          );
        })}

        <TouchableOpacity
          onPress={() => {
            setCustom(true);
            handleCustom(customInput);
          }}
          activeOpacity={0.85}
          style={[styles.pill, custom && styles.pillActive]}
          accessibilityRole="radio"
          accessibilityState={{ selected: custom }}
        >
          <AppText
            size="label"
            style={{ color: custom ? COLORS.primary : COLORS.text }}
          >
            Custom
          </AppText>
        </TouchableOpacity>
      </View>

      {custom && (
        <TextInput
          value={customInput}
          onChangeText={handleCustom}
          placeholder="Enter tip amount"
          placeholderTextColor="#9CA3AF"
          keyboardType="decimal-pad"
          style={styles.input}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  pill: {
    paddingHorizontal: 14,
    height: 38,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#fff",
  },
  pillActive: {
    borderColor: COLORS.primary,
    backgroundColor: "#FFF7ED",
  },
  input: {
    height: 44,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 12,
    paddingHorizontal: 12,
    fontSize: 15,
    color: COLORS.text,
  },
});
