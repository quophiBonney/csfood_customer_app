import AppText from "@/constants/apptext";
import { COLORS } from "@/constants/colors";
import { useAppSelector } from "@/store";
import { selectCartCount } from "@/store/slices/cartSlice";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";

const CARD_SHADOW = {
  shadowColor: "#0F172A",
  shadowOpacity: 0.06,
  shadowRadius: 6,
  shadowOffset: { width: 0, height: 2 },
  elevation: 2,
};

export default function HomeHeader() {
  const router = useRouter();
  const cartCount = useAppSelector(selectCartCount);

  const goToCart = () => router.push("/(tabs)/cart");

  return (
    <View className="bg-slate-100 flex-row justify-between items-center pt-10 px-4 pb-4">
      {/* Search */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Search"
        className="w-11 h-11 rounded-full bg-white items-center justify-center active:opacity-60"
        style={CARD_SHADOW}
      >
        <Ionicons name="search" size={20} color={COLORS.text} />
      </Pressable>

      {/* Location pill */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Change location, currently Accra, Ghana"
        className="flex-row items-center gap-1.5 bg-white px-4 h-11 rounded-full active:opacity-60"
        style={CARD_SHADOW}
      >
        <Ionicons name="location-sharp" size={16} color={COLORS.primary} />
        <AppText size="label" style={{ color: COLORS.text }}>
          Accra - Ghana
        </AppText>
        <Ionicons name="chevron-down" size={14} color={COLORS.textMuted} />
      </Pressable>

      {/* Cart with badge */}
      <Pressable
        onPress={goToCart}
        accessibilityRole="button"
        accessibilityLabel={`Cart, ${cartCount} item${cartCount === 1 ? "" : "s"}`}
        className="w-11 h-11 rounded-full bg-white items-center justify-center active:opacity-60"
        style={CARD_SHADOW}
      >
        <Ionicons name="cart-outline" size={20} color={COLORS.text} />

        {cartCount > 0 && (
          <View style={[styles.badge, { backgroundColor: COLORS.primary }]}>
            <AppText size="label" style={styles.badgeText}>
              {cartCount > 99 ? "99+" : cartCount}
            </AppText>
          </View>
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    position: "absolute",
    top: -2,
    right: -2,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#fff", // ring so the badge reads clearly on the white card
  },
  badgeText: {
    color: "#fff",
    fontSize: 9,
    fontWeight: "700",
    lineHeight: 11,
  },
});
