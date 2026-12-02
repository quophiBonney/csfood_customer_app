import CategoryFilterSheet from "@/components/categories/CategoryFilterSheet";
import CategoryHeader from "@/components/categories/CategoryHeader";
import {
  CategoryFilterState,
  countActiveFilters,
  DEFAULT_CATEGORY_FILTERS,
} from "@/components/categories/filterTypes";
import AppText from "@/constants/apptext";
import { COLORS } from "@/constants/colors";
import { useAppDispatch, useAppSelector } from "@/store";
import {
  fetchBranches,
  selectBranches,
  selectBranchLoading,
  selectSelectedBranch,
} from "@/store/slices/branchSlice";
import { selectCategoryById } from "@/store/slices/menuSlice";
import { Ionicons } from "@expo/vector-icons";
import BottomSheet from "@gorhom/bottom-sheet";
import { useLocalSearchParams, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useCallback, useEffect, useRef, useState } from "react";
import { ScrollView, StyleSheet, TouchableOpacity, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const FALLBACK_HERO = {
  uri: "https://images.pexels.com/photos/1639557/pexels-photo-1639557.jpeg?auto=compress&cs=tinysrgb&w=1000",
};

/** Route params can arrive as string | string[]. */
const first = (v?: string | string[]) => (Array.isArray(v) ? v[0] : v);

export default function CategoryScreen() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const insets = useSafeAreaInsets();
  const heroHeight = 150;

  const params = useLocalSearchParams<{
    categoryId?: string | string[];
    categoryName?: string | string[];
    categoryImage?: string | string[];
  }>();
  const categoryId = first(params.categoryId);
  const paramName = first(params.categoryName);
  const paramImage = first(params.categoryImage);

  /* Branch — auto-picked by the slice. */
  const branches = useAppSelector(selectBranches);
  const branchesLoading = useAppSelector(selectBranchLoading);
  const selectedBranch = useAppSelector(selectSelectedBranch);
  const branchId = selectedBranch?._id ?? "";

  /* Category details for the hero (falls back to the route params). */
  const storeCategory = useAppSelector((s) =>
    categoryId ? selectCategoryById(s, categoryId) : undefined,
  );

  /*
   * Bootstrap branches (deep-link safety). The items themselves are loaded by
   * <ActualCategories />, which fetches them for the selected branch.
   */
  useEffect(() => {
    if (!branchesLoading && branches.length === 0) {
      dispatch(fetchBranches());
    }
  }, [dispatch, branchesLoading, branches.length]);

  const displayName = storeCategory?.name ?? paramName ?? "Category";
  const heroUri = storeCategory?.imageUrl || paramImage || "";
  const hero = heroUri ? { uri: heroUri } : FALLBACK_HERO;

  const filterSheetRef = useRef<BottomSheet>(null);
  const [filters, setFilters] = useState<CategoryFilterState>(
    DEFAULT_CATEGORY_FILTERS,
  );
  const activeCount = countActiveFilters(filters);

  const openFilters = useCallback(() => {
    filterSheetRef.current?.expand();
  }, []);
  const handleApply = useCallback(
    (next: CategoryFilterState) => setFilters(next),
    [],
  );
  const handleReset = useCallback(
    () => setFilters(DEFAULT_CATEGORY_FILTERS),
    [],
  );

  return (
    <GestureHandlerRootView style={styles.screen}>
      <StatusBar style="light" />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <CategoryHeader image={hero} height={heroHeight}>
          <View style={[styles.topBar, { paddingTop: insets.top + 8 }]}>
            <TouchableOpacity
              style={styles.circleBtn}
              onPress={() => router.back()}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Go back"
            >
              <Ionicons name="chevron-back" size={23} color="#fff" />
            </TouchableOpacity>

            <AppText
              size="header"
              className="text-white"
              numberOfLines={1}
              style={styles.title}
            >
              {displayName}
            </AppText>

            <TouchableOpacity
              style={styles.circleBtn}
              onPress={openFilters}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Sort and filter"
            >
              <Ionicons name="options-outline" size={23} color="#fff" />
              {activeCount > 0 && <View style={styles.badge} />}
            </TouchableOpacity>
          </View>
        </CategoryHeader>

        {/* <CategorySheet style={{ height: "100%" }}>
          {!branchId && branchesLoading ? (
            <View style={{ padding: 24, alignItems: "center" }}>
              <AppText size="label" style={{ color: COLORS.textMuted }}>
                Loading branches…
              </AppText>
            </View>
          ) : (
            // Header ("Rice", item count) + ONLY the items in this category.
            <ActualCategories
              categoryId={categoryId}
              categoryName={displayName}
              categoryImage={heroUri || undefined}
              filters={filters}
            />
          )}
        </CategorySheet> */}
      </ScrollView>

      <View style={styles.sheetOverlay} pointerEvents="box-none">
        <CategoryFilterSheet
          ref={filterSheetRef}
          initialFilters={filters}
          onApply={handleApply}
          onReset={handleReset}
        />
      </View>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#fff" },
  scroll: { flex: 1 },
  content: { flexGrow: 1, paddingBottom: 120 },

  sheetOverlay: {
    ...StyleSheet.absoluteFill,
    zIndex: 100,
    elevation: 100,
  },

  topBar: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 16,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  title: { flex: 1, textAlign: "center", marginHorizontal: 8 },
  circleBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(0,0,0,0.35)",
    alignItems: "center",
    justifyContent: "center",
  },
  badge: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: COLORS.primary,
    borderWidth: 1.5,
    borderColor: "#fff",
  },
});
