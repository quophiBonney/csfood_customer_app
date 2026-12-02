import AppText from "@/constants/apptext";
import { COLORS } from "@/constants/colors";
import { useAppDispatch, useAppSelector } from "@/store";
import {
  fetchBranches,
  selectBranches,
  selectBranchLoading,
  selectSelectedBranch,
} from "@/store/slices/branchSlice";
import {
  fetchCategories,
  fetchMenuItems,
  selectCategories,
  selectCategoriesLoading,
  selectItemsLoading,
  selectMenuItems,
  selectMenuItemsBranchId,
  type MenuCategory,
  type MenuItem,
} from "@/store/slices/menuSlice";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";

const PLACEHOLDER = {
  uri: "https://via.placeholder.com/100/E6E8F0/9CA3AF?text=%20",
};

type CategoriesProps = {
  onSeeAllPress?: () => void;
  onCategoryPress?: (category: MenuCategory) => void;
  onItemPress?: (item: MenuItem) => void;
};

export default function Categories({
  onSeeAllPress,
  onCategoryPress,
  onItemPress,
}: CategoriesProps) {
  const dispatch = useAppDispatch();
  const router = useRouter();

  /* Branch — auto-picked by the slice after the first fetch. */
  const branches = useAppSelector(selectBranches);
  const branchesLoading = useAppSelector(selectBranchLoading);
  const selectedBranch = useAppSelector(selectSelectedBranch);
  const branchId = selectedBranch?._id ?? "";

  /* Menu */
  const categories = useAppSelector(selectCategories);
  const categoriesLoading = useAppSelector(selectCategoriesLoading);
  const items = useAppSelector(selectMenuItems);
  const itemsLoading = useAppSelector(selectItemsLoading);
  const itemsBranchId = useAppSelector(selectMenuItemsBranchId);

  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(
    null,
  );

  /* Bootstrap branches once per app session (branch isn't persisted). */
  useEffect(() => {
    if (!branchesLoading && branches.length === 0) {
      dispatch(fetchBranches());
    }
  }, [dispatch, branchesLoading, branches.length]);

  /* Categories are global — load once. */
  useEffect(() => {
    dispatch(fetchCategories());
  }, [dispatch]);

  /* Items are branch-scoped — fetch when the auto-picked branch lands. */
  useEffect(() => {
    if (branchId && itemsBranchId !== branchId) {
      dispatch(fetchMenuItems({ branchId }));
    }
  }, [dispatch, branchId, itemsBranchId]);

  const filteredItems = selectedCategoryId
    ? items.filter((i) => i.categoryId === selectedCategoryId)
    : items;

  const handleCategoryPress = (category: MenuCategory) => {
    setSelectedCategoryId((prev) =>
      prev === category._id ? null : category._id,
    );
    if (onCategoryPress) return onCategoryPress(category);

    router.push({
      pathname: "/(screens)/categories",
      params: {
        categoryId: category._id,
        categoryName: category.name,
        categoryImage: category.imageUrl ?? "",
        // branchId intentionally omitted — the detail screen reads it from the store.
      },
    });
  };

  const handleSeeAll = () => {
    if (onSeeAllPress) return onSeeAllPress();
    router.push("/(screens)/categories");
  };

  return (
    <View style={styles.container}>
      <View style={styles.header} className="mt-4 px-4">
        <AppText size="header" style={styles.title}>
          What are you looking for?
        </AppText>
        <TouchableOpacity onPress={handleSeeAll} activeOpacity={0.7}>
          <AppText size="label" style={styles.seeAll}>
            See all
          </AppText>
        </TouchableOpacity>
      </View>

      {categoriesLoading && categories.length === 0 ? (
        <View style={styles.loader}>
          <ActivityIndicator color={COLORS.textMuted} />
        </View>
      ) : (
        <FlatList
          data={categories}
          horizontal
          keyExtractor={(item) => item._id}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          ListEmptyComponent={
            <View style={styles.empty}>
              <AppText size="label" style={styles.emptyText}>
                No categories available
              </AppText>
            </View>
          }
          renderItem={({ item }) => {
            const active = selectedCategoryId === item._id;
            return (
              <TouchableOpacity
                activeOpacity={0.8}
                style={styles.pill}
                onPress={() => handleCategoryPress(item)}
              >
                <View style={styles.column}>
                  <View style={[styles.circle, active && styles.circleActive]}>
                    <Image
                      source={
                        item.imageUrl ? { uri: item.imageUrl } : PLACEHOLDER
                      }
                      resizeMode="cover"
                      style={styles.pillImage}
                    />
                  </View>
                  <AppText
                    size="label"
                    className="text-center"
                    numberOfLines={1}
                    style={active ? styles.pillActive : undefined}
                  >
                    {item.name}
                  </AppText>
                </View>
              </TouchableOpacity>
            );
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { width: "100%" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  title: { color: COLORS.text },
  seeAll: { color: COLORS.textMuted },

  listContent: { paddingHorizontal: 16, paddingRight: 24 },
  separator: { width: 20 },
  pill: { alignItems: "center", justifyContent: "flex-start" },
  column: { alignItems: "center", gap: 4 },
  circle: {
    width: 70,
    height: 70,
    borderRadius: 40,
    backgroundColor: "#E6E8F0",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  circleActive: { borderWidth: 2, borderColor: "#5A31F4" },
  pillImage: {
    width: 45,
    height: 45,
    borderRadius: 50,
    backgroundColor: "#E4E4E8",
  },
  pillActive: { fontWeight: "600" },

  loader: { paddingVertical: 24, alignItems: "center" },
  empty: { paddingHorizontal: 16, paddingVertical: 16 },
  emptyText: { color: COLORS.textMuted },

  sectionHeader: { marginTop: 24, marginBottom: 8 },
  itemsContent: { paddingHorizontal: 16, paddingBottom: 24, gap: 12 },
  itemRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 8,
  },
  itemImage: {
    width: 64,
    height: 64,
    borderRadius: 10,
    backgroundColor: "#E4E4E8",
  },
  itemInfo: { flex: 1, marginLeft: 12, gap: 2 },
  itemDesc: { color: COLORS.textMuted },
  itemPrice: { color: COLORS.text, marginTop: 2 },
});
