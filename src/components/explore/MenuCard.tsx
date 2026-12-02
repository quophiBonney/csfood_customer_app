import AppText from "@/constants/apptext";
import { COLORS } from "@/constants/colors";
import { formatPrice, type MenuItem } from "@/store/slices/menuSlice";
import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Image, StyleSheet, TouchableOpacity, View } from "react-native";

const PLACEHOLDER = {
  uri: "https://via.placeholder.com/300/E6E8F0/9CA3AF?text=%20",
};

type Props = {
  item: MenuItem;
  onPress: () => void;
  onFavoriteToggle?: (item: MenuItem, isFav: boolean) => void;
};

export default function MenuCard({ item, onPress, onFavoriteToggle }: Props) {
  const [isFav, setIsFav] = useState(false);

  // The slice's MenuItem has no rating yet; the pill shows only if the backend sends one.
  const rating = (item as unknown as { rating?: number }).rating;

  const toggleFav = () => {
    const next = !isFav;
    setIsFav(next);
    onFavoriteToggle?.(item, next);
  };

  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.9}
      style={styles.card}
      accessibilityRole="button"
      accessibilityLabel={`${item.name}, ${formatPrice(item.priceMinor)}`}
    >
      <View style={styles.imageWrap}>
        <Image
          source={item.imageUrl ? { uri: item.imageUrl } : PLACEHOLDER}
          resizeMode="cover"
          style={styles.image}
        />

        <TouchableOpacity
          onPress={toggleFav}
          hitSlop={8}
          style={styles.heartBtn}
          activeOpacity={0.8}
        >
          <Ionicons
            name={isFav ? "heart" : "heart-outline"}
            size={16}
            color="#fff"
          />
        </TouchableOpacity>

        {typeof rating === "number" && (
          <View style={styles.ratingPill}>
            <Ionicons name="star" size={12} color={COLORS.yellow} />
            <AppText size="caption2" style={{ color: COLORS.text }}>
              {rating.toFixed(1)}
            </AppText>
          </View>
        )}
      </View>

      <View style={styles.body}>
        <AppText size="bonney" numberOfLines={1} style={{ color: COLORS.text }}>
          {item.name}
        </AppText>
        {item.description ? (
          <AppText
            size="label"
            numberOfLines={1}
            style={{ color: COLORS.textMuted, marginTop: 2 }}
          >
            {item.description}
          </AppText>
        ) : null}

        <View style={styles.meta}>
          <AppText size="bonney" style={{ color: COLORS.primary }}>
            {formatPrice(item.priceMinor)}
          </AppText>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: "#fff",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#F3F4F6",
    overflow: "hidden",
  },
  imageWrap: {
    width: "100%",
    aspectRatio: 1,
    backgroundColor: "#F3F4F6",
  },
  image: { width: "100%", height: "100%" },
  heartBtn: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: "rgba(0,0,0,0.35)",
    alignItems: "center",
    justifyContent: "center",
  },
  ratingPill: {
    position: "absolute",
    left: 8,
    bottom: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: "#fff",
  },
  body: { padding: 10 },
  meta: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 8,
  },
});
