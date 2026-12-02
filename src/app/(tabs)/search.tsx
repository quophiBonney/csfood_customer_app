import {
  ActiveFilters,
  CategoryChips,
  DEFAULT_FILTERS,
  ExploreEmptyState,
  FilterSheet,
  MenuCard,
  SearchBar,
  activeFilterCount,
  applyFilters,
  type FilterState,
} from "@/components/explore";
import AppText from "@/constants/apptext";
import { COLORS } from "@/constants/colors";
import { useAppDispatch, useAppSelector } from "@/store";
import { selectSelectedBranch } from "@/store/slices/branchSlice";
import {
  fetchMenuItems,
  selectCategories,
  selectMenuItems,
  selectMenuItemsBranchId,
} from "@/store/slices/menuSlice";
import { Ionicons } from "@expo/vector-icons";
import type BottomSheet from "@gorhom/bottom-sheet";
import { useRouter } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function ExploreScreen() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const insets = useSafeAreaInsets();
  const sheetRef = useRef<BottomSheet | null>(null);

  /* Real data from the menu slice */
  const branchId = useAppSelector(selectSelectedBranch)?._id ?? "";
  const items = useAppSelector(selectMenuItems);
  const itemsBranchId = useAppSelector(selectMenuItemsBranchId);
  const itemsStatus = useAppSelector((s) => s.menu.itemsStatus);
  const itemsError = useAppSelector((s) => s.menu.itemsError);
  const categories = useAppSelector(selectCategories);

  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);

  // Load the items for the selected branch (re-fetches when the branch changes).
  useEffect(() => {
    if (branchId && itemsBranchId !== branchId) {
      dispatch(fetchMenuItems({ branchId }));
    }
  }, [dispatch, branchId, itemsBranchId]);

  const filtered = useMemo(
    () => applyFilters(items, filters),
    [items, filters],
  );
  const filterCount = activeFilterCount(filters);

  const isLoading =
    (!branchId || itemsStatus === "idle" || itemsStatus === "loading") &&
    items.length === 0;

  const openSheet = () => sheetRef.current?.snapToIndex(0);

  const resetAll = () =>
    setFilters({ ...DEFAULT_FILTERS, query: filters.query });

  const retry = () => {
    if (branchId) dispatch(fetchMenuItems({ branchId }));
  };

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 8 }]}>
      {/* Search + filter button */}
      <View style={styles.searchRow}>
        <SearchBar
          value={filters.query}
          onChange={(query) => setFilters((f) => ({ ...f, query }))}
        />
        <TouchableOpacity
          onPress={openSheet}
          activeOpacity={0.85}
          style={styles.filterBtn}
          accessibilityRole="button"
          accessibilityLabel="Open filters"
        >
          <Ionicons name="options-outline" size={20} color={COLORS.text} />
          {filterCount > 0 ? (
            <View style={styles.filterBadge}>
              <AppText size="caption2" style={{ color: "#fff" }}>
                {filterCount}
              </AppText>
            </View>
          ) : null}
        </TouchableOpacity>
      </View>

      {/* Category chips (loads the real categories itself) */}
      <View style={{ marginTop: 10 }}>
        <CategoryChips
          selectedId={filters.categoryId}
          onSelect={(categoryId) => setFilters((f) => ({ ...f, categoryId }))}
        />
      </View>

      {/* Applied filters */}
      <ActiveFilters
        filters={filters}
        categories={categories}
        onChange={setFilters}
      />

      {/* Results count */}
      <View style={styles.countRow}>
        <AppText size="label" style={{ color: COLORS.textMuted }}>
          {filtered.length} {filtered.length === 1 ? "dish" : "dishes"}
        </AppText>
      </View>

      {/* Grid */}
      {isLoading ? (
        <View style={styles.stateWrap}>
          <ActivityIndicator color={COLORS.primary} />
        </View>
      ) : itemsStatus === "failed" && items.length === 0 ? (
        <View style={styles.stateWrap}>
          <AppText size="label" style={{ color: COLORS.textMuted }}>
            {itemsError ?? "Couldn't load the menu."}
          </AppText>
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={retry}
            style={styles.retryBtn}
          >
            <AppText size="label" style={{ color: COLORS.text }}>
              Try again
            </AppText>
          </TouchableOpacity>
        </View>
      ) : filtered.length === 0 ? (
        <ExploreEmptyState onReset={resetAll} query={filters.query} />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item._id}
          numColumns={2}
          columnWrapperStyle={styles.column}
          contentContainerStyle={[
            styles.listContent,
            { paddingBottom: insets.bottom + 120 },
          ]}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <MenuCard
              item={item}
              onPress={() =>
                router.push({
                  pathname: "/(screens)/menu-item-details",
                  params: { id: item._id, categoryId: item.categoryId },
                })
              }
            />
          )}
        />
      )}

      <FilterSheet
        ref={sheetRef}
        initialFilters={filters}
        onApply={setFilters}
        onReset={resetAll}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#fff" },

  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 16,
  },
  filterBtn: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: "#F3F4F6",
    alignItems: "center",
    justifyContent: "center",
  },
  filterBadge: {
    position: "absolute",
    top: 6,
    right: 6,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 5,
    borderRadius: 9,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
  },

  countRow: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 4,
  },

  stateWrap: { paddingVertical: 40, alignItems: "center", gap: 10 },
  retryBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: "#E6E8F0",
  },

  listContent: {
    paddingHorizontal: 16,
    paddingTop: 8,
    gap: 12,
  },
  column: { gap: 12 },
});
