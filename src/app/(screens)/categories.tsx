// app/(screens)/menu-item-details.tsx
import ActualCategories from "@/components/categories/ActualCategories";
import CategoryHeader from "@/components/categories/CategoryHeader";
import CategorySheet from "@/components/categories/CategorySheet";
import AppText from "@/constants/apptext";
import { COLORS } from "@/constants/colors";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useMemo, useState } from "react";
import {
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

// In production this comes from your store/API by `id`.
const HERO = {
  uri: "https://images.pexels.com/photos/1639557/pexels-photo-1639557.jpeg?auto=compress&cs=tinysrgb&w=1000",
};

const BASE_PRICE = 45.5;
const MIN_QTY = 1;
const MAX_QTY = 99;

type Extra = { id: string; label: string; price: number };

const EXTRAS: Extra[] = [
  { id: "cheese", label: "Extra cheese", price: 3.0 },
  { id: "bacon", label: "Bacon strips", price: 5.0 },
  { id: "jalapeno", label: "Jalapeños", price: 2.0 },
];

export default function CategoryScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const heroHeight = 150;

  const [quantity, setQuantity] = useState(1);
  const [selectedExtras, setSelectedExtras] = useState<Set<string>>(
    () => new Set(),
  );

  const canDecrement = quantity > MIN_QTY;
  const canIncrement = quantity < MAX_QTY;

  const decrement = () => {
    if (canDecrement) setQuantity((q) => Math.max(MIN_QTY, q - 1));
  };

  const increment = () => {
    if (canIncrement) setQuantity((q) => Math.min(MAX_QTY, q + 1));
  };

  const toggleExtra = (extraId: string) => {
    setSelectedExtras((prev) => {
      const next = new Set(prev);
      if (next.has(extraId)) {
        next.delete(extraId);
      } else {
        next.add(extraId);
      }
      return next;
    });
  };

  const extrasTotal = useMemo(
    () =>
      EXTRAS.filter((e) => selectedExtras.has(e.id)).reduce(
        (sum, e) => sum + e.price,
        0,
      ),
    [selectedExtras],
  );

  const totalPrice = (BASE_PRICE + extrasTotal) * quantity;
  return (
    <View style={styles.screen}>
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
              <Ionicons name="arrow-back" size={22} color="#fff" />
            </TouchableOpacity>
            <AppText size="header" className="text-white">
              Cheeseburger
            </AppText>
            <TouchableOpacity
              style={styles.circleBtn}
              onPress={() => {}}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Favorite"
            >
              <Ionicons name="heart-outline" size={22} color="#fff" />
            </TouchableOpacity>
          </View>
        </CategoryHeader>

        <CategorySheet style={{ height: "100%" }}>
          <ActualCategories />
          <ActualCategories />
          <ActualCategories />
        </CategorySheet>
      </ScrollView>

      {/* Sticky CTA — Bolt Food style */}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#fff" },
  scroll: { flex: 1 },
  content: { flexGrow: 1, paddingBottom: 120 }, // leave room for sticky footer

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

  restaurant: { color: COLORS.textMuted },
  name: { color: COLORS.text, marginTop: 4 },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 10,
  },
  dot: {
    width: 3,
    height: 3,
    borderRadius: 2,
    backgroundColor: "#D1D5DB",
    marginHorizontal: 4,
  },
  description: {
    color: COLORS.text,
    marginTop: 16,
    lineHeight: 22,
  },
  divider: {
    height: 1,
    backgroundColor: "#F3F4F6",
    marginVertical: 20,
  },
  sectionTitle: { marginBottom: 8, color: COLORS.text },
  optionRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },

  footer: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 12,
    gap: 10,
    backgroundColor: "#fff",
    borderTopWidth: 1,
    borderTopColor: "#F3F4F6",
  },
  counterBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  counterValue: {
    minWidth: 32,
    textAlign: "center",
    color: COLORS.text,
  },

  cta: {
    flexDirection: "column",
    alignItems: "center",
    gap: 3,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 35,
    height: 50,
    borderRadius: 14,
  },
});
