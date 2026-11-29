import { StyleSheet, View, ViewProps } from "react-native";

export function SectionCard({ style, ...rest }: ViewProps) {
  return <View style={[s.card, style]} {...rest} />;
}

const s = StyleSheet.create({
  card: {
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: "#F1F2F4",
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 10,
    elevation: 1,
  },
});
