import {
  CategoryFilterState,
  DEFAULT_CATEGORY_FILTERS,
  applyCategoryFilters,
} from "@/components/categories/filterTypes";
import AppText from "@/constants/apptext";
import { COLORS } from "@/constants/colors";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import {
  FlatList,
  Image,
  ImageSourcePropType,
  StyleSheet,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from "react-native";

export type TopPick = {
  id: string;
  name: string;
  store: string;
  image: ImageSourcePropType;
  prepTime: number;
  rating: number;
  reviews: string;
  deliveryFeeThreshold: number;
  price: number;
  discountPercent?: number;
};

type TopPicksProps = {
  title?: string;
  items?: TopPick[];
  onSeeAllPress?: () => void;
  onItemPress?: (item: TopPick) => void;
  onFavoriteToggle?: (item: TopPick, isFavorite: boolean) => void;
  filters?: CategoryFilterState;
};

const DEFAULT_ITEMS: TopPick[] = [
  {
    id: "1",
    name: "Cheeseburger",
    store: "Burger Haven",
    image: {
      uri: "https://images.pexels.com/photos/1639557/pexels-photo-1639557.jpeg?auto=compress&cs=tinysrgb&w=600",
    },
    prepTime: 31,
    rating: 4.8,
    reviews: "335+",
    deliveryFeeThreshold: 26,
    price: 8.99,
    discountPercent: 10,
  },
  {
    id: "2",
    name: "BBQ Bacon",
    store: "Burger Haven",
    image: {
      uri: "https://images.pexels.com/photos/2983101/pexels-photo-2983101.jpeg?auto=compress&cs=tinysrgb&w=600",
    },
    prepTime: 27,
    rating: 4.7,
    reviews: "210+",
    deliveryFeeThreshold: 26,
    price: 10.49,
    discountPercent: 25,
  },
  {
    id: "3",
    name: "Chicken Wrap",
    store: "Wrap Station",
    image: {
      uri: "https://images.pexels.com/photos/461198/pexels-photo-461198.jpeg?auto=compress&cs=tinysrgb&w=600",
    },
    prepTime: 22,
    rating: 4.6,
    reviews: "180+",
    deliveryFeeThreshold: 20,
    price: 7.5,
  },
];

const CARD_SPACING = 16;
const SIDE_PADDING = 0;

export default function ActualCategories({
  title = "Top Rated",
  items = DEFAULT_ITEMS,
  onSeeAllPress,
  onItemPress,
  onFavoriteToggle,
  filters = DEFAULT_CATEGORY_FILTERS,
}: TopPicksProps) {
  const { width: screenWidth } = useWindowDimensions();
  const cardWidth = Math.min(screenWidth * 0.78, 200);

  // Sort + filter the list using the settings from the bottom sheet
  const visibleItems = useMemo(
    () => applyCategoryFilters(items, filters),
    [items, filters],
  );

  return (
    <View style={styles.container}>
      <FlatList
        data={visibleItems}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        scrollEnabled={false}
        contentContainerStyle={styles.listContent}
        ItemSeparatorComponent={() => <View style={{ height: CARD_SPACING }} />}
        renderItem={({ item }) => (
          <PickCard
            item={item}
            width={cardWidth}
            onItemPress={onItemPress}
            onFavoriteToggle={onFavoriteToggle}
          />
        )}
      />
    </View>
  );
}

function PickCard({
  item,
  width,
  onItemPress,
  onFavoriteToggle,
}: {
  item: TopPick;
  width: number;
  onItemPress?: (item: TopPick) => void;
  onFavoriteToggle?: (item: TopPick, isFavorite: boolean) => void;
}) {
  const router = useRouter();
  const [isFavorite, setIsFavorite] = useState(false);

  const handlePress = () => {
    if (onItemPress) {
      onItemPress(item);
      return;
    }
    router.navigate({
      pathname: "/details",
      params: { id: item.id },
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
      <View className="flex flex-row justify-between">
        <View style={styles.imageWrap} className="mb-5">
          <Image source={item.image} resizeMode="cover" style={styles.image} />
        </View>

        <View className="flex pt-5 px-4">
          <View className="">
            <AppText size="bonney" numberOfLines={1}>
              {item.name}
            </AppText>

            <View className="flex flex-row justify-between items-center pt-1 gap-5">
              <View className="flex flex-row gap-1">
                <Ionicons name="star" size={14} color={COLORS.yellow} />
                <AppText size="caption2" style={{ color: COLORS.textMuted }}>
                  {item.rating.toFixed(1)}
                </AppText>
              </View>
              <AppText size="label2" style={{ color: COLORS.primary }}>
                GHS {item.price.toFixed(2)}
              </AppText>
            </View>

            {!!item.discountPercent && item.discountPercent > 0 && (
              <View className="flex flex-row justify-between items-center gap-5">
                <AppText size="label2" style={{ color: COLORS.textMuted }}>
                  Discount
                </AppText>
                <View
                  className="px-3 rounded"
                  style={{ backgroundColor: COLORS.primary }}
                >
                  <AppText size="label2" style={{ color: COLORS.white }}>
                    {item.discountPercent}%
                  </AppText>
                </View>
              </View>
            )}
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: { width: "100%" },
  listContent: {
    paddingHorizontal: SIDE_PADDING,
  },
  imageWrap: {
    width: 150,
    height: 100,
    borderRadius: 10,
    overflow: "hidden",
    backgroundColor: COLORS.pill,
  },
  image: {
    width: "100%",
    height: "100%",
  },
});
