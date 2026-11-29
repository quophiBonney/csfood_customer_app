import AppText from "@/constants/apptext";
import { COLORS } from "@/constants/colors";
import { StyleSheet, View } from "react-native";

export function PriceRow({
  label,
  value,
  muted,
  bold,
}: {
  label: string;
  value: string;
  muted?: boolean;
  bold?: boolean;
}) {
  return (
    <View style={s.row}>
      <AppText
        size="label"
        style={{ color: muted ? COLORS.textMuted : COLORS.text }}
      >
        {label}
      </AppText>
      <AppText
        size="label"
        style={{ color: COLORS.text, fontWeight: bold ? "800" : "600" }}
      >
        {value}
      </AppText>
    </View>
  );
}

const s = StyleSheet.create({
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 4,
  },
});
