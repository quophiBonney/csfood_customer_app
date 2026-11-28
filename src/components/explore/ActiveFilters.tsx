import AppText from "@/constants/apptext";
import { COLORS } from "@/constants/colors";
import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import {
  Category,
  DEFAULT_FILTERS,
  FilterState,
  PRICE_RANGES,
  SORT_OPTIONS,
} from "./types";

type Props = {
  filters: FilterState;
  categories: Category[];
  onChange: (filters: FilterState) => void;
};

export default function ActiveFilters({
  filters,
  categories,
  onChange,
}: Props) {
  const chips: { key: string; label: string; clear: () => void }[] = [];

  if (filters.categoryId) {
    const cat = categories.find((c) => c.id === filters.categoryId);
    if (cat) {
      chips.push({
        key: "cat",
        label: cat.name,
        clear: () => onChange({ ...filters, categoryId: null }),
      });
    }
  }

  if (filters.priceRange !== "any") {
    chips.push({
      key: "price",
      label: PRICE_RANGES[filters.priceRange].label,
      clear: () => onChange({ ...filters, priceRange: "any" }),
    });
  }

  if (filters.sort !== "popular") {
    chips.push({
      key: "sort",
      label: SORT_OPTIONS[filters.sort],
      clear: () => onChange({ ...filters, sort: "popular" }),
    });
  }

  if (filters.minRating > 0) {
    chips.push({
      key: "rating",
      label: `${filters.minRating.toFixed(1)}+ rating`,
      clear: () => onChange({ ...filters, minRating: 0 }),
    });
  }

  if (chips.length === 0) return null;

  return (
    <View style={styles.wrap}>
      {chips.map((chip) => (
        <TouchableOpacity
          key={chip.key}
          onPress={chip.clear}
          activeOpacity={0.85}
          style={styles.chip}
        >
          <AppText size="label" style={{ color: COLORS.primary }}>
            {chip.label}
          </AppText>
          <Ionicons name="close" size={14} color={COLORS.primary} />
        </TouchableOpacity>
      ))}

      {chips.length > 1 ? (
        <TouchableOpacity
          onPress={() => onChange({ ...DEFAULT_FILTERS, query: filters.query })}
          activeOpacity={0.7}
          style={styles.clearAll}
        >
          <AppText size="label" style={{ color: COLORS.textMuted }}>
            Clear all
          </AppText>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    height: 30,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.primary,
    backgroundColor: "#FFF7ED",
  },
  clearAll: {
    justifyContent: "center",
    paddingHorizontal: 8,
    height: 30,
  },
});
