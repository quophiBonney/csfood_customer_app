// app/(screens)/menu-item-details.tsx
import DetailHeader from "@/components/menuItem/DetailHeader";
import DetailSheet from "@/components/menuItem/DetailSheet";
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

export default function MenuItemDetails() {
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
        <DetailHeader image={HERO} height={heroHeight}>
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
        </DetailHeader>

        <DetailSheet>
          <AppText size="header2" className="text-center">
            Cheeseburger
          </AppText>

          <View className="flex flex-row justify-between items-center mt-4">
            <View className="items-center">
              <AppText size="bonney" className="mb-1">
                <Ionicons name="star-sharp" size={14} />
                4.8
              </AppText>
              <AppText size="label" style={{ color: COLORS.textMuted }}>
                (5,000+)
              </AppText>
            </View>
            <View className="border border-gray-300 h-full" />
            <View className="items-center">
              <AppText size="bonney" className="mb-1">
                <Ionicons name="bicycle-sharp" size={14} />
                GHS 40
              </AppText>
              <AppText size="label" style={{ color: COLORS.textMuted }}>
                50
              </AppText>
            </View>
            <View className="border border-gray-300 h-full" />
            <View className="items-center">
              <AppText size="bonney" className="mb-1">
                <Ionicons name="watch" size={14} />
                30-46
              </AppText>
              <AppText size="label" style={{ color: COLORS.textMuted }}>
                mins
              </AppText>
            </View>
          </View>

          <AppText size="body" style={styles.description}>
            Juicy beef patty, melted cheddar, crisp lettuce, tomato, pickles and
            our signature secret sauce on a toasted brioche bun.
          </AppText>

          <View style={styles.divider} />

          <AppText size="title" style={styles.sectionTitle}>
            Customize your meal
          </AppText>

          {EXTRAS.map((opt) => {
            const selected = selectedExtras.has(opt.id);
            return (
              <TouchableOpacity
                key={opt.id}
                style={styles.optionRow}
                activeOpacity={0.7}
                onPress={() => toggleExtra(opt.id)}
              >
                <View style={styles.optionLeft}>
                  <Ionicons
                    name={selected ? "checkbox" : "square-outline"}
                    size={20}
                    color={selected ? COLORS.primary : "#9CA3AF"}
                  />
                  <AppText size="body">{opt.label}</AppText>
                </View>
                <AppText size="label" style={{ color: COLORS.primary }}>
                  + GHS {opt.price.toFixed(2)}
                </AppText>
              </TouchableOpacity>
            );
          })}
        </DetailSheet>
      </ScrollView>

      {/* Sticky CTA — Bolt Food style */}
      <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
        {/*counter*/}
        <View className="border border-gray-200 rounded-2xl flex flex-row w-36 h-14 px-2 justify-between items-center">
          <TouchableOpacity
            onPress={decrement}
            disabled={!canDecrement}
            activeOpacity={0.7}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Decrease quantity"
            accessibilityState={{ disabled: !canDecrement }}
            style={styles.counterBtn}
          >
            <Ionicons
              name="remove"
              size={22}
              color={canDecrement ? COLORS.text : "#D1D5DB"}
            />
          </TouchableOpacity>

          <AppText
            size="bonney"
            style={styles.counterValue}
            accessibilityLabel={`Quantity ${quantity}`}
          >
            {quantity}
          </AppText>

          <TouchableOpacity
            onPress={increment}
            disabled={!canIncrement}
            activeOpacity={0.7}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Increase quantity"
            accessibilityState={{ disabled: !canIncrement }}
            style={styles.counterBtn}
          >
            <Ionicons
              name="add"
              size={22}
              color={canIncrement ? COLORS.text : "#D1D5DB"}
            />
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={styles.cta}
          activeOpacity={0.85}
          onPress={() => {
            /* dispatch add-to-cart */
          }}
        >
          <AppText size="bonney" className="text-white pt-2">
            Add
          </AppText>
          <AppText size="bonney" className="text-white">
            GHS{totalPrice.toFixed(2)}
          </AppText>
        </TouchableOpacity>
      </View>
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
  optionLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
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
