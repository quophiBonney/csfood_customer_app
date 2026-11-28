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
  type Category,
  type FilterState,
  type MenuItem,
} from "@/components/explore";
import AppText from "@/constants/apptext";
import { COLORS } from "@/constants/colors";
import { Ionicons } from "@expo/vector-icons";
import type BottomSheet from "@gorhom/bottom-sheet";
import { useRouter } from "expo-router";
import { useMemo, useRef, useState } from "react";
import { FlatList, StyleSheet, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

// Mock data — replace with Redux/API
const CATEGORIES: Category[] = [
  { id: "burgers", name: "Burgers", icon: "fast-food" },
  { id: "pizza", name: "Pizza", icon: "pizza" },
  { id: "sushi", name: "Sushi", icon: "fish" },
  { id: "healthy", name: "Healthy", icon: "leaf" },
  { id: "drinks", name: "Drinks", icon: "cafe" },
];

const ITEMS: MenuItem[] = [
  {
    id: "1",
    name: "Cheeseburger",
    image: {
      uri: "https://images.pexels.com/photos/1639557/pexels-photo-1639557.jpeg?auto=compress&cs=tinysrgb&w=400",
    },
    restaurant: "Burger Haven",
    categoryId: "burgers",
    price: 45.5,
    rating: 4.8,
    prepTime: 31,
  },
  {
    id: "2",
    name: "BBQ Bacon",
    image: {
      uri: "https://images.pexels.com/photos/2983101/pexels-photo-2983101.jpeg?auto=compress&cs=tinysrgb&w=400",
    },
    restaurant: "Burger Haven",
    categoryId: "burgers",
    price: 55.0,
    rating: 4.7,
    prepTime: 27,
  },
  {
    id: "3",
    name: "Margherita",
    image: {
      uri: "https://images.pexels.com/photos/825661/pexels-photo-825661.jpeg?auto=compress&cs=tinysrgb&w=400",
    },
    restaurant: "Pizza Roma",
    categoryId: "pizza",
    price: 65.0,
    rating: 4.6,
    prepTime: 35,
  },
  {
    id: "4",
    name: "Salmon Nigiri",
    image: {
      uri: "https://images.pexels.com/photos/2098085/pexels-photo-2098085.jpeg?auto=compress&cs=tinysrgb&w=400",
    },
    restaurant: "Sushi Zen",
    categoryId: "sushi",
    price: 120.0,
    rating: 4.9,
    prepTime: 40,
  },
  {
    id: "5",
    name: "Caesar Salad",
    image: {
      uri: "https://images.pexels.com/photos/1059905/pexels-photo-1059905.jpeg?auto=compress&cs=tinysrgb&w=400",
    },
    restaurant: "Green Bowl",
    categoryId: "healthy",
    price: 32.0,
    rating: 4.4,
    prepTime: 18,
  },
  {
    id: "6",
    name: "Iced Latte",
    image: {
      uri: "https://images.pexels.com/photos/1193335/pexels-photo-1193335.jpeg?auto=compress&cs=tinysrgb&w=400",
    },
    restaurant: "Brew Co.",
    categoryId: "drinks",
    price: 18.0,
    rating: 4.5,
    prepTime: 8,
  },
];

export default function ExploreScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const sheetRef = useRef<BottomSheet | null>(null);

  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);

  const filtered = useMemo(() => applyFilters(ITEMS, filters), [filters]);
  const filterCount = activeFilterCount(filters);

  const openSheet = () => sheetRef.current?.snapToIndex(0);

  const resetAll = () =>
    setFilters({ ...DEFAULT_FILTERS, query: filters.query });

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

      {/* Category chips */}
      <View style={{ marginTop: 10 }}>
        <CategoryChips
          categories={CATEGORIES}
          selectedId={filters.categoryId}
          onSelect={(categoryId) => setFilters((f) => ({ ...f, categoryId }))}
        />
      </View>

      {/* Applied filters */}
      <ActiveFilters
        filters={filters}
        categories={CATEGORIES}
        onChange={setFilters}
      />

      {/* Results count */}
      <View style={styles.countRow}>
        <AppText size="label" style={{ color: COLORS.textMuted }}>
          {filtered.length} {filtered.length === 1 ? "dish" : "dishes"}
        </AppText>
      </View>

      {/* Grid */}
      {filtered.length === 0 ? (
        <ExploreEmptyState onReset={resetAll} query={filters.query} />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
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
                  pathname: "/(screens)/details",
                  params: { id: item.id },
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

  listContent: {
    paddingHorizontal: 16,
    paddingTop: 8,
    gap: 12,
  },
  column: { gap: 12 },
});
