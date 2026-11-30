// app/(screens)/categories.tsx
import ActualCategories from "@/components/categories/ActualCategories";
import CategoryFilterSheet from "@/components/categories/CategoryFilterSheet";
import CategoryHeader from "@/components/categories/CategoryHeader";
import CategorySheet from "@/components/categories/CategorySheet";
import {
  CategoryFilterState,
  DEFAULT_CATEGORY_FILTERS,
  countActiveFilters,
} from "@/components/categories/filterTypes";
import AppText from "@/constants/apptext";
import { COLORS } from "@/constants/colors";
import { Ionicons } from "@expo/vector-icons";
import BottomSheet from "@gorhom/bottom-sheet";
import { useLocalSearchParams, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useCallback, useRef, useState } from "react";
import { ScrollView, StyleSheet, TouchableOpacity, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { useSafeAreaInsets } from "react-native-safe-area-context";

// In production this comes from your store/API by `id`.
const HERO = {
  uri: "https://images.pexels.com/photos/1639557/pexels-photo-1639557.jpeg?auto=compress&cs=tinysrgb&w=1000",
};

export default function CategoryScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const heroHeight = 150;

  const filterSheetRef = useRef<BottomSheet>(null);
  const [filters, setFilters] = useState<CategoryFilterState>(
    DEFAULT_CATEGORY_FILTERS,
  );

  const activeCount = countActiveFilters(filters);

  const openFilters = useCallback(() => {
    filterSheetRef.current?.expand();
  }, []);

  const handleApply = useCallback((next: CategoryFilterState) => {
    setFilters(next);
  }, []);

  const handleReset = useCallback(() => {
    setFilters(DEFAULT_CATEGORY_FILTERS);
  }, []);

  return (
    <GestureHandlerRootView style={styles.screen}>
      <StatusBar style="light" />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <CategoryHeader image={HERO} height={heroHeight}>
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
            <AppText size="header" className="text-white">
              Cheeseburger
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

        <CategorySheet style={{ height: "100%" }}>
          <ActualCategories filters={filters} />
          <ActualCategories filters={filters} />
          <ActualCategories filters={filters} />
        </CategorySheet>
      </ScrollView>

      {/* Full-screen overlay so the sheet measures against the whole screen.
          box-none lets touches pass through to the page when it's closed. */}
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
  },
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
