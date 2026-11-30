// components/menu/MenuItemFilterSheet.tsx
import AppText from "@/constants/apptext";
import { COLORS } from "@/constants/colors";
import { Ionicons } from "@expo/vector-icons";
import BottomSheet, {
  BottomSheetBackdrop,
  BottomSheetScrollView,
} from "@gorhom/bottom-sheet";
import { forwardRef, useCallback, useEffect, useMemo, useState } from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";

// ── Types ────────────────────────────────────────────────────────
export type SortOption = "default" | "az" | "za";
export type PriceRangeKey =
  "all" | "under-20" | "20-50" | "50-100" | "over-100";
export type DiscountKey = "all" | "any" | "7-plus" | "15-plus" | "25-plus";

export type MenuFilterState = {
  sort: SortOption;
  priceRange: PriceRangeKey;
  discount: DiscountKey;
};

export const DEFAULT_MENU_FILTERS: MenuFilterState = {
  sort: "default",
  priceRange: "all",
  discount: "all",
};

// ── Option maps ──────────────────────────────────────────────────
const SORT_OPTIONS: Record<SortOption, string> = {
  default: "Default order",
  az: "Name: A → Z",
  za: "Name: Z → A",
};

const PRICE_RANGES: Record<PriceRangeKey, string> = {
  all: "All prices",
  "under-20": "Under $20",
  "20-50": "$20 – $50",
  "50-100": "$50 – $100",
  "over-100": "Over $100",
};

const DISCOUNT_OPTIONS: Record<DiscountKey, string> = {
  all: "All items",
  any: "Discounted only",
  "7-plus": "7% off or more",
  "15-plus": "15% off or more",
  "25-plus": "25% off or more",
};

// ── Component ────────────────────────────────────────────────────
type Props = {
  isOpen: boolean;
  onClose: () => void;
  initialFilters: MenuFilterState;
  onApply: (filters: MenuFilterState) => void;
  onReset: () => void;
};

const MenuItemFilterSheet = forwardRef<BottomSheet, Props>(
  ({ isOpen, onClose, initialFilters, onApply, onReset }, ref) => {
    const snapPoints = useMemo(() => ["70%", "92%"], []);
    const [draft, setDraft] = useState<MenuFilterState>(initialFilters);

    useEffect(() => {
      if (isOpen) setDraft(initialFilters);
    }, [isOpen, initialFilters]);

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
      setDraft(DEFAULT_MENU_FILTERS);
      onReset();
    };

    const handleApply = () => {
      onApply(draft);
      onClose();
    };

    return (
      <BottomSheet
        ref={ref}
        // 🔑 KEY CHANGE: index is derived from state, not hardcoded -1
        index={isOpen ? 0 : -1}
        snapPoints={snapPoints}
        enablePanDownToClose
        // 🔑 Tell the parent when the user closes it (swipe / backdrop tap)
        onChange={(idx) => {
          if (idx === -1) onClose();
        }}
        backdropComponent={renderBackdrop}
        handleIndicatorStyle={styles.handle}
        backgroundStyle={styles.sheetBg}
      >
        <BottomSheetScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          {/* Header */}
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
            {(Object.keys(SORT_OPTIONS) as SortOption[]).map((key) => (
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
                label={PRICE_RANGES[key]}
                active={draft.priceRange === key}
                onPress={() => setDraft((d) => ({ ...d, priceRange: key }))}
              />
            ))}
          </View>

          {/* Discount */}
          <AppText size="title" style={styles.sectionTitle}>
            Discounts
          </AppText>
          <View style={{ gap: 8 }}>
            {(Object.keys(DISCOUNT_OPTIONS) as DiscountKey[]).map((key) => (
              <RadioRow
                key={key}
                label={DISCOUNT_OPTIONS[key]}
                active={draft.discount === key}
                onPress={() => setDraft((d) => ({ ...d, discount: key }))}
              />
            ))}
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
              Apply filters
            </AppText>
          </TouchableOpacity>
        </View>
      </BottomSheet>
    );
  },
);

MenuItemFilterSheet.displayName = "MenuItemFilterSheet";
export default MenuItemFilterSheet;

// ── Sub-component ────────────────────────────────────────────────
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

// ── Styles ───────────────────────────────────────────────────────
const styles = StyleSheet.create({
  sheetBg: { backgroundColor: "#fff", borderRadius: 24 },
  handle: { backgroundColor: "#D1D5DB", width: 42, height: 4 },
  content: { paddingHorizontal: 20, paddingTop: 4, paddingBottom: 100 },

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

  footer: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 50,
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
