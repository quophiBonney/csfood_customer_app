import { StyleSheet, View } from "react-native";

export function PerforationDivider({ color = "#FAFAF9" }: { color?: string }) {
  return (
    <View style={s.wrap}>
      <View style={[s.circle, { backgroundColor: color, marginLeft: -7 }]} />
      <View style={s.line} />
      <View style={[s.circle, { backgroundColor: color, marginRight: -7 }]} />
    </View>
  );
}

const s = StyleSheet.create({
  wrap: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 14,
    marginHorizontal: -16,
  },
  circle: { width: 14, height: 14, borderRadius: 7 },
  line: {
    flex: 1,
    height: 1,
    borderBottomWidth: 1,
    borderStyle: "dashed",
    borderColor: "#E5E7EB",
  },
});
