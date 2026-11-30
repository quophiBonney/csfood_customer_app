import AppText from "@/constants/apptext";
import { COLORS } from "@/constants/colors";
import { Ionicons } from "@expo/vector-icons";
import BottomSheet, {
  BottomSheetBackdrop,
  BottomSheetScrollView,
} from "@gorhom/bottom-sheet";
import { forwardRef, useCallback, useMemo, useState } from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import {
  CategoryFilterState,
  DEFAULT_CATEGORY_FILTERS,
  DISCOUNT_OPTIONS,
  DiscountKey,
  PRICE_RANGES,
  PriceRangeKey,
  SORT_OPTIONS,
  SortOrder,
} from "./filterTypes";

type Props = {
  initialFilters: CategoryFilterState;
  onApply: (filters: CategoryFilterState) => void;
  onReset: () => void;
};

const CategoryFilterSheet = forwardRef<BottomSheet, Props>(
  ({ initialFilters, onApply, onReset }, ref) => {
    const snapPoints = useMemo(() => ["78%", "95%"], []);

    const [draft, setDraft] = useState<CategoryFilterState>(initialFilters);

    const renderBackdrop = useCallback(
      (props: any) => (
        <BottomSheetBackdrop
          {...props}
          disappearsOnIndex={-1}
          appearsOnIndex={0}
          opacity={0.5}
          pressBehavior="close"
        />
      ),
      [],
    );

    const handleReset = () => {
      setDraft(DEFAULT_CATEGORY_FILTERS);
      onReset();
    };

    const handleApply = () => {
      onApply(draft);
      (ref as any)?.current?.close?.();
    };

    return (
      <BottomSheet
        ref={ref}
        index={-1}
        snapPoints={snapPoints}
        enablePanDownToClose
        backdropComponent={renderBackdrop}
        handleIndicatorStyle={styles.handle}
        backgroundStyle={styles.sheetBg}
        onChange={(idx) => {
          // Re-sync the draft with the applied filters whenever the sheet opens
          if (idx >= 0) setDraft(initialFilters);
        }}
      >
        <BottomSheetScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.titleRow}>
            <AppText size="header2" style={{ color: COLORS.text }}>
              Sort & Filter
            </AppText>
            <TouchableOpacity onPress={handleReset} hitSlop={8}>
              <AppText size="label" style={{ color: COLORS.primary }}>
                Reset all
              </AppText>
            </TouchableOpacity>
          </View>

          {/* Sort alphabetically */}
          <AppText size="title" style={styles.sectionTitle}>
            Sort alphabetically
          </AppText>
          <View style={{ gap: 8 }}>
            {(Object.keys(SORT_OPTIONS) as SortOrder[]).map((key) => (
              <RadioRow
                key={key}
                label={SORT_OPTIONS[key]}
                active={draft.sort === key}
                onPress={() => setDraft((d) => ({ ...d, sort: key }))}
              />
            ))}
          </View>

          {/* Price range */}
          <AppText size="title" style={styles.sectionTitle}>
            Price range
          </AppText>
          <View style={{ gap: 8 }}>
            {(Object.keys(PRICE_RANGES) as PriceRangeKey[]).map((key) => (
              <RadioRow
                key={key}
                label={PRICE_RANGES[key].label}
                active={draft.priceRange === key}
                onPress={() => setDraft((d) => ({ ...d, priceRange: key }))}
              />
            ))}
          </View>

          {/* Discounts */}
          <AppText size="title" style={styles.sectionTitle}>
            Discounts
          </AppText>
          <View style={styles.pillRow}>
            {(Object.keys(DISCOUNT_OPTIONS) as DiscountKey[]).map((key) => {
              const active = draft.discount === key;
              return (
                <TouchableOpacity
                  key={key}
                  onPress={() => setDraft((d) => ({ ...d, discount: key }))}
                  activeOpacity={0.85}
                  style={[styles.pill, active && styles.pillActive]}
                >
                  <AppText
                    size="label"
                    style={{ color: active ? COLORS.primary : COLORS.text }}
                  >
                    {DISCOUNT_OPTIONS[key].label}
                  </AppText>
                </TouchableOpacity>
              );
            })}
          </View>
        </BottomSheetScrollView>

        {/* Sticky footer */}
        <View style={styles.footer}>
          <TouchableOpacity
            activeOpacity={0.85}
            style={styles.applyBtn}
            onPress={handleApply}
          >
            <Ionicons name="checkmark" size={18} color="#fff" />
            <AppText size="bonney" style={{ color: "#fff", fontWeight: "700" }}>
              Apply
            </AppText>
          </TouchableOpacity>
        </View>
      </BottomSheet>
    );
  },
);

CategoryFilterSheet.displayName = "CategoryFilterSheet";
export default CategoryFilterSheet;

function RadioRow({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.85}
      style={[styles.radioRow, active && styles.radioRowActive]}
      accessibilityRole="radio"
      accessibilityState={{ selected: active }}
    >
      <AppText size="body" style={{ color: COLORS.text, flex: 1 }}>
        {label}
      </AppText>
      <View style={[styles.radio, active && styles.radioActive]}>
        {active && <View style={styles.radioDot} />}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  sheetBg: { backgroundColor: "#fff", borderRadius: 24 },
  handle: { backgroundColor: "#D1D5DB", width: 42, height: 4 },
  content: { paddingHorizontal: 20, paddingTop: 4, paddingBottom: 120 },

  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 3,
    marginTop: 3,
  },
  sectionTitle: { color: COLORS.text, marginTop: 16, marginBottom: 10 },

  radioRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 14,
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  radioRowActive: {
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

  pillRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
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

  footer: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 28,
    backgroundColor: "#fff",
    borderTopWidth: 1,
    borderTopColor: "#F3F4F6",
  },
  applyBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    height: 50,
    borderRadius: 14,
    backgroundColor: COLORS.primary,
  },
});
