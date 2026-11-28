import AppText from "@/constants/apptext";
import { COLORS } from "@/constants/colors";
import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, TouchableOpacity, View } from "react-native";

type Props = {
  onReset: () => void;
  query?: string;
};

export default function ExploreEmptyState({ onReset, query }: Props) {
  return (
    <View style={styles.wrap}>
      <View style={styles.iconWrap}>
        <Ionicons name="search" size={40} color={COLORS.primary} />
      </View>
      <AppText size="header2" style={styles.title}>
        No dishes found
      </AppText>
      <AppText size="body" style={styles.subtitle}>
        {query
          ? `We couldn't find anything matching "${query}". Try a different search or loosen your filters.`
          : "Try adjusting your filters to see more results."}
      </AppText>
      <TouchableOpacity
        onPress={onReset}
        activeOpacity={0.85}
        style={styles.btn}
        accessibilityRole="button"
      >
        <AppText size="bonney" style={{ color: "#fff", fontWeight: "700" }}>
          Clear filters
        </AppText>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: "center", paddingVertical: 60, paddingHorizontal: 32 },
  iconWrap: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: "#FFF7ED",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
  },
  title: { color: COLORS.text, textAlign: "center" },
  subtitle: {
    color: COLORS.textMuted,
    textAlign: "center",
    marginTop: 6,
    marginBottom: 24,
    lineHeight: 20,
  },
  btn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 24,
    height: 48,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
});
