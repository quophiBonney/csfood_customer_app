import {
  CategoryFilterState,
  DEFAULT_CATEGORY_FILTERS,
} from "@/components/categories/filterTypes";
import AppText from "@/constants/apptext";
import { COLORS } from "@/constants/colors";
import { useAppDispatch, useAppSelector } from "@/store";
import { selectSelectedBranch } from "@/store/slices/branchSlice";
import {
  fetchCategories,
  fetchCategoryItems,
  formatPrice,
  selectCategories,
  selectCategoryItemsEntry,
  type MenuItem,
} from "@/store/slices/menuSlice";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  StyleSheet,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from "react-native";

const PLACEHOLDER = {
  uri: "https://via.placeholder.com/150/E6E8F0/9CA3AF?text=%20",
};

const NO_ITEMS: MenuItem[] = [];

const CARD_SPACING = 16;
const SIDE_PADDING = 16;

const FALLBACK = {
  discountPercent: 20,
  rating: 4.8,
  reviews: "335+",
  prepTime: 31,
};

const norm = (v?: string) => (v ?? "").trim().toLowerCase();

type Props = {
  /** Category to show, by name — e.g. <ActualCategories categoryName="Rice" />. */
  categoryName?: string;
  /** Optional: skip the name lookup when you already have the category's _id. */
  categoryId?: string | null;
  filters?: CategoryFilterState;
  /** Render nothing when the category has no items / isn't found / failed. */
  hideWhenEmpty?: boolean;
  onSeeAllPress?: () => void;
  /** Optional override. If omitted, cards navigate to /details. */
  onItemPress?: (item: MenuItem) => void;
  onFavoriteToggle?: (item: MenuItem, isFavorite: boolean) => void;
};

/** Client-side filtering: price range + sort (the only fields MenuItem has). */
function filterMenuItems(
  items: MenuItem[],
  filters: CategoryFilterState,
): MenuItem[] {
  let out = items;

  const f = filters as unknown as {
    minPriceMinor?: number;
    maxPriceMinor?: number;
    sortBy?: "price_asc" | "price_desc" | "name";
  };

  if (typeof f.minPriceMinor === "number") {
    out = out.filter((i) => i.priceMinor >= f.minPriceMinor!);
  }
  if (typeof f.maxPriceMinor === "number") {
    out = out.filter((i) => i.priceMinor <= f.maxPriceMinor!);
  }

  switch (f.sortBy) {
    case "price_asc":
      out = [...out].sort((a, b) => a.priceMinor - b.priceMinor);
      break;
    case "price_desc":
      out = [...out].sort((a, b) => b.priceMinor - a.priceMinor);
      break;
    case "name":
      out = [...out].sort((a, b) => a.name.localeCompare(b.name));
      break;
  }

  return out;
}

export default function ActualCategories({
  categoryName,
  categoryId,
  filters = DEFAULT_CATEGORY_FILTERS,
  hideWhenEmpty = false,
  onSeeAllPress,
  onItemPress,
  onFavoriteToggle,
}: Props) {
  const dispatch = useAppDispatch();
  const { width: screenWidth } = useWindowDimensions();
  const cardWidth = Math.min(screenWidth * 0.78, 200);

  const categories = useAppSelector(selectCategories);
  const categoriesStatus = useAppSelector((s) => s.menu.categoriesStatus);
  const selectedBranch = useAppSelector(selectSelectedBranch);
  const branchId = selectedBranch?._id ?? "";

  const category = useMemo(() => {
    if (categoryId) return categories.find((c) => c._id === categoryId);
    if (categoryName) {
      return categories.find((c) => norm(c.name) === norm(categoryName));
    }
    return undefined;
  }, [categories, categoryId, categoryName]);

  const resolvedId = categoryId || category?._id || "";

  const entry = useAppSelector((s) =>
    resolvedId && branchId
      ? selectCategoryItemsEntry(s, branchId, resolvedId)
      : undefined,
  );

  useEffect(() => {
    if (categoriesStatus === "idle") dispatch(fetchCategories());
  }, [dispatch, categoriesStatus]);

  useEffect(() => {
    if (resolvedId && branchId) {
      dispatch(fetchCategoryItems({ branchId, categoryId: resolvedId }));
    }
  }, [dispatch, resolvedId, branchId]);

  const load = () => {
    if (resolvedId && branchId) {
      dispatch(fetchCategoryItems({ branchId, categoryId: resolvedId }));
    }
  };

  const items = entry?.items ?? NO_ITEMS;
  const visibleItems = useMemo(
    () => filterMenuItems(items, filters),
    [items, filters],
  );

  const title = category?.name ?? categoryName ?? "Menu";
  const categoriesSettled =
    categoriesStatus === "succeeded" || categoriesStatus === "failed";
  const isLoading = !entry || entry.status === "loading";

  const header = <SectionHeader title={title} onSeeAllPress={onSeeAllPress} />;

  /* Nothing to look up. */
  if (!categoryId && !categoryName) {
    return (
      <View style={styles.stateWrap}>
        <AppText size="label" style={styles.emptyText}>
          Choose a category to see its items.
        </AppText>
      </View>
    );
  }

  /* Still turning the name into a category… */
  if (!resolvedId) {
    if (!categoriesSettled) {
      return (
        <View style={styles.container}>
          {header}
          <View style={styles.stateWrap}>
            <ActivityIndicator color={COLORS.primary} />
          </View>
        </View>
      );
    }
    if (hideWhenEmpty) return null;
    return (
      <View style={styles.container}>
        {header}
        <View style={styles.stateWrap}>
          <AppText size="label" style={styles.emptyText}>
            {categoriesStatus === "failed"
              ? "Couldn't load categories."
              : `No category named "${title}" was found.`}
          </AppText>
        </View>
      </View>
    );
  }

  if (
    hideWhenEmpty &&
    visibleItems.length === 0 &&
    (entry?.status === "succeeded" || entry?.status === "failed")
  ) {
    return null;
  }

  return (
    <View style={styles.container}>
      {header}

      {(!branchId || isLoading) && items.length === 0 ? (
        <View style={styles.stateWrap}>
          <ActivityIndicator color={COLORS.primary} />
        </View>
      ) : entry?.status === "failed" && items.length === 0 ? (
        <View style={styles.stateWrap}>
          <AppText size="label" style={styles.emptyText}>
            {entry.error ?? "Couldn't load items."}
          </AppText>
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={load}
            style={styles.retryButton}
          >
            <AppText size="label" style={styles.retryText}>
              Try again
            </AppText>
          </TouchableOpacity>
        </View>
      ) : visibleItems.length === 0 ? (
        <View style={styles.stateWrap}>
          <AppText size="label" style={styles.emptyText}>
            {items.length > 0
              ? "No items match your filters"
              : `No items in ${title} yet`}
          </AppText>
        </View>
      ) : (
        <FlatList
          data={visibleItems}
          horizontal
          keyExtractor={(item) => item._id}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
          ItemSeparatorComponent={() => (
            <View style={{ width: CARD_SPACING }} />
          )}
          decelerationRate="fast"
          snapToInterval={cardWidth + CARD_SPACING}
          snapToAlignment="start"
          renderItem={({ item }) => (
            <PickCard
              item={item}
              width={cardWidth}
              categoryId={resolvedId}
              onItemPress={onItemPress}
              onFavoriteToggle={onFavoriteToggle}
            />
          )}
        />
      )}
    </View>
  );
}

function SectionHeader({
  title,
  onSeeAllPress,
}: {
  title: string;
  onSeeAllPress?: () => void;
}) {
  return (
    <View style={styles.header}>
      <AppText size="title" style={styles.title}>
        {title}
      </AppText>
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={onSeeAllPress}
        style={styles.seeAllRow}
        hitSlop={8}
      >
        <AppText size="label">See All</AppText>
        <Ionicons name="chevron-forward" size={18} />
      </TouchableOpacity>
    </View>
  );
}

function PickCard({
  item,
  width,
  categoryId,
  onItemPress,
  onFavoriteToggle,
}: {
  item: MenuItem;
  width: number;
  categoryId: string;
  onItemPress?: (item: MenuItem) => void;
  onFavoriteToggle?: (item: MenuItem, isFavorite: boolean) => void;
}) {
  const router = useRouter();
  const [isFavorite, setIsFavorite] = useState(false);

  // Use real values if the backend provides them, otherwise the design defaults.
  const extra = item as unknown as {
    rating?: number;
    reviews?: string;
    prepTime?: number;
    discountPercent?: number;
  };
  const rating = extra.rating ?? FALLBACK.rating;
  const reviews = extra.reviews ?? FALLBACK.reviews;
  const prepTime = extra.prepTime ?? FALLBACK.prepTime;
  const discountPercent = extra.discountPercent ?? FALLBACK.discountPercent;

  const handlePress = () => {
    if (onItemPress) {
      onItemPress(item);
      return;
    }
    router.navigate({
      pathname: "/menu-item-details",
      params: { id: item._id, categoryId },
    });
  };

  const handleFavorite = () => {
    const next = !isFavorite;
    setIsFavorite(next);
    onFavoriteToggle?.(item, next);
  };

  return (
    <TouchableOpacity
      activeOpacity={0.9}
      onPress={handlePress}
      style={{ width }}
    >
      {/* Image area */}
      <View style={styles.imageWrap}>
        <Image
          source={item.imageUrl ? { uri: item.imageUrl } : PLACEHOLDER}
          resizeMode="cover"
          style={styles.image}
        />

        {/* Top overlay: discount + favorite */}
        <View style={styles.overlayTop} pointerEvents="box-none">
          <View style={styles.discountBadge}>
            <AppText size="caption2" style={{ color: COLORS.white }}>
              {discountPercent}%
            </AppText>
          </View>

          <TouchableOpacity
            activeOpacity={0.8}
            onPress={handleFavorite}
            style={styles.heartButton}
            hitSlop={8}
          >
            <Ionicons
              name={isFavorite ? "heart" : "heart-outline"}
              size={18}
              color={COLORS.white}
            />
          </TouchableOpacity>
        </View>

        {/* Bottom overlay: rating */}
        <View style={styles.ratingPill}>
          <Ionicons name="star" size={14} color={COLORS.yellow} />
          <AppText size="caption2" style={{ color: COLORS.text }}>
            {rating.toFixed(1)} ({reviews})
          </AppText>
        </View>
      </View>

      {/* Details */}
      <View style={styles.details}>
        <AppText size="bonney" numberOfLines={1}>
          {item.name}
        </AppText>

        <View style={styles.metaRow}>
          <AppText size="label">{prepTime} mins</AppText>
          <AppText size="label2" style={{ color: COLORS.primary }}>
            {formatPrice(item.priceMinor)}
          </AppText>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: { width: "100%" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: SIDE_PADDING,
    marginBottom: 14,
  },
  title: {
    fontSize: 20,
    fontWeight: "700",
    color: COLORS.secondary,
  },
  seeAllRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  listContent: {
    paddingHorizontal: SIDE_PADDING,
  },
  imageWrap: {
    aspectRatio: 2,
    borderRadius: 10,
    overflow: "hidden",
    backgroundColor: COLORS.pill,
  },
  image: {
    width: "100%",
    height: "100%",
  },
  overlayTop: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 12,
    paddingTop: 12,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  discountBadge: {
    borderRadius: 5,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  heartButton: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  ratingPill: {
    position: "absolute",
    right: 8,
    bottom: 8,
    flexDirection: "row",
    gap: 6,
    alignItems: "center",
    backgroundColor: COLORS.white,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  details: {
    paddingHorizontal: 5,
    paddingTop: 10,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    width: "100%",
    marginTop: 4,
  },

  stateWrap: { paddingVertical: 40, alignItems: "center", gap: 10 },
  emptyText: { color: COLORS.textMuted, textAlign: "center" },
  retryButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: "#E6E8F0",
  },
  retryText: { color: COLORS.text },
});
