import DetailHeader from "@/components/menuItem/DetailHeader";
import DetailSheet from "@/components/menuItem/DetailSheet";
import AppText from "@/constants/apptext";
import { COLORS } from "@/constants/colors";
import { useAppDispatch, useAppSelector } from "@/store";
import { selectSelectedBranch } from "@/store/slices/branchSlice";
import {
  fetchCategoryItems,
  formatPrice,
  selectCategoryItemsEntry,
} from "@/store/slices/menuSlice";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const PLACEHOLDER = {
  uri: "https://via.placeholder.com/600/E6E8F0/9CA3AF?text=%20",
};

const MIN_QTY = 1;
const MAX_QTY = 99;

type Extra = { id: string; label: string; priceMinor: number };

/** Turns the item's modifiers into selectable extras (defensive about field names). */
function toExtras(modifiers: unknown[] | undefined): Extra[] {
  return (modifiers ?? []).map((m, i) => {
    const r = m as Record<string, any>;
    return {
      id: String(r._id ?? r.id ?? i),
      label: String(r.name ?? r.label ?? "Option"),
      priceMinor: Number(r.priceMinor ?? r.priceDeltaMinor ?? 0),
    };
  });
}

export default function MenuItemDetails() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const insets = useSafeAreaInsets();
  const heroHeight = 150;

  const { id, categoryId } = useLocalSearchParams<{
    id: string;
    categoryId?: string;
  }>();

  const branchId = useAppSelector(selectSelectedBranch)?._id ?? "";
  const entry = useAppSelector((s) =>
    categoryId && branchId
      ? selectCategoryItemsEntry(s, branchId, categoryId)
      : undefined,
  );

  // Normally already cached by ActualCategories; fetch if opened directly.
  useEffect(() => {
    if (categoryId && branchId && !entry) {
      dispatch(fetchCategoryItems({ branchId, categoryId }));
    }
  }, [dispatch, categoryId, branchId, entry]);

  const item = useMemo(
    () => entry?.items.find((i) => i._id === id),
    [entry, id],
  );
  const extra = (item ?? {}) as {
    rating?: number;
    reviews?: string;
    prepTime?: number;
  };
  const rating = extra.rating ?? 4.8;
  const reviews = extra.reviews ?? "5,000+";
  const prepTime = extra.prepTime;
  const prepLabel = prepTime ? `${prepTime}-${prepTime + 15}` : "30-46";
  const extras = useMemo(() => toExtras(item?.modifiers), [item]);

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
      if (next.has(extraId)) next.delete(extraId);
      else next.add(extraId);
      return next;
    });
  };

  const extrasTotalMinor = useMemo(
    () =>
      extras
        .filter((e) => selectedExtras.has(e.id))
        .reduce((sum, e) => sum + e.priceMinor, 0),
    [extras, selectedExtras],
  );

  const totalMinor = ((item?.priceMinor ?? 0) + extrasTotalMinor) * quantity;

  const topBar = (
    <View style={[styles.topBar, { paddingTop: insets.top + 8 }]}>
      <TouchableOpacity
        style={styles.circleBtn}
        onPress={() => router.back()}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel="Go back"
      >
        <Ionicons name="chevron-back" size={22} color="#fff" />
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
  );

  /* Loading / not found */
  if (!item) {
    const failed = entry?.status === "failed" || (entry && !item);
    return (
      <View style={styles.screen}>
        <StatusBar style="dark" />
        <View style={[styles.stateWrap, { paddingTop: insets.top + 60 }]}>
          {failed ? (
            <>
              <AppText size="label" style={{ color: COLORS.textMuted }}>
                We couldn't find this item.
              </AppText>
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => router.back()}
                style={styles.backLink}
              >
                <AppText size="label" style={{ color: COLORS.text }}>
                  Go back
                </AppText>
              </TouchableOpacity>
            </>
          ) : (
            <ActivityIndicator color={COLORS.primary} />
          )}
        </View>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <DetailHeader
          image={item.imageUrl ? { uri: item.imageUrl } : PLACEHOLDER}
          height={heroHeight}
        >
          {topBar}
        </DetailHeader>

        <DetailSheet>
          <AppText size="header" className="text-center">
            {item.name}
          </AppText>

          <View className="flex flex-row justify-between items-center mt-4">
            <View className="items-center">
              <AppText size="bonney" className="mb-1">
                <Ionicons name="star-sharp" size={14} />
                {rating.toFixed(1)}
              </AppText>
              <AppText size="label" style={{ color: COLORS.textMuted }}>
                ({reviews})
              </AppText>
            </View>

            <View className="border border-gray-300 h-full" />

            <View className="items-center">
              <AppText size="bonney" className="mb-1">
                <Ionicons name="bicycle-sharp" size={14} />
                {formatPrice(item.priceMinor)}
              </AppText>
              <AppText size="label" style={{ color: COLORS.textMuted }}>
                50
              </AppText>
            </View>

            <View className="border border-gray-300 h-full" />

            <View className="items-center">
              <AppText size="bonney" className="mb-1">
                <Ionicons name="watch" size={14} />
                {prepLabel}
              </AppText>
              <AppText size="label" style={{ color: COLORS.textMuted }}>
                mins
              </AppText>
            </View>
          </View>

          {item.description ? (
            <AppText size="body" style={styles.description}>
              {item.description}
            </AppText>
          ) : null}

          {extras.length > 0 && (
            <>
              <View style={styles.divider} />

              <AppText size="title" style={styles.sectionTitle}>
                Customize your meal
              </AppText>

              {extras.map((opt) => {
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
                    {opt.priceMinor > 0 && (
                      <AppText size="label" style={{ color: COLORS.primary }}>
                        + {formatPrice(opt.priceMinor)}
                      </AppText>
                    )}
                  </TouchableOpacity>
                );
              })}
            </>
          )}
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
            /* dispatch add-to-cart with item._id, quantity, [...selectedExtras] */
          }}
        >
          <AppText size="bonney" className="text-white pt-2">
            Add
          </AppText>
          <AppText size="bonney" className="text-white">
            {formatPrice(totalMinor)}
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

  stateWrap: { alignItems: "center", gap: 12 },
  backLink: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: "#E6E8F0",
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
