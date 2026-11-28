import AppText from "@/constants/apptext";
import { COLORS } from "@/constants/colors";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState } from "react";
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
};

type TopPicksProps = {
  title?: string;
  items?: TopPick[];
  onSeeAllPress?: () => void;
  /** Optional override. If omitted, cards navigate to /(tabs)/menu-item-details. */
  onItemPress?: (item: TopPick) => void;
  onFavoriteToggle?: (item: TopPick, isFavorite: boolean) => void;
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
const SIDE_PADDING = 16;

export default function TopPicks({
  title = "Top Rated",
  items = DEFAULT_ITEMS,
  onSeeAllPress,
  onItemPress,
  onFavoriteToggle,
}: TopPicksProps) {
  const { width: screenWidth } = useWindowDimensions();
  const cardWidth = Math.min(screenWidth * 0.78, 200);

  return (
    <View style={styles.container}>
      {/* Header */}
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

      {/* Horizontal carousel */}
      <FlatList
        data={items}
        horizontal
        keyExtractor={(item) => item.id}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        ItemSeparatorComponent={() => <View style={{ width: CARD_SPACING }} />}
        decelerationRate="fast"
        snapToInterval={cardWidth + CARD_SPACING}
        snapToAlignment="start"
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
      {/* Image area */}
      <View style={styles.imageWrap}>
        <Image source={item.image} resizeMode="cover" style={styles.image} />

        {/* Top overlay: discount + favorite */}
        <View style={styles.overlayTop} pointerEvents="box-none">
          <View style={styles.discountBadge}>
            <AppText size="caption2" style={{ color: COLORS.white }}>
              20%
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
            {item.rating.toFixed(1)} ({item.reviews})
          </AppText>
        </View>
      </View>

      {/* Details */}
      <View style={styles.details}>
        <AppText size="bonney" numberOfLines={1}>
          {item.name}
        </AppText>

        <View style={styles.metaRow}>
          <AppText size="label">{item.prepTime} mins</AppText>
          <AppText size="label2" style={{ color: COLORS.primary }}>
            GHS {item.price.toFixed(2)}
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
    aspectRatio: 2, // responsive — no more hard-coded 200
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
});
