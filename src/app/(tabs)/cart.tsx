// app/(tabs)/cart.tsx  — or wherever your CartScreen lives
import CartCheckoutBar from "@/components/cart/CartCheckoutBar";
import CartItemRow from "@/components/cart/CartItemRow";
import CartSummary from "@/components/cart/CartSummary";
import DeliveryMap from "@/components/cart/DeliveryAddress";
import DeliveryAddressSheet from "@/components/ui/DeliveryAddressSheet";
import AppText from "@/constants/apptext";
import { COLORS } from "@/constants/colors";
import { useAppDispatch, useAppSelector } from "@/store";
import {
  cartTotalMinor,
  removeLine,
  selectCartCount,
  selectCartLines,
  selectCartSubtotalMinor,
  setLineQuantity,
} from "@/store/slices/cartSlice";
import {
  selectSelectedAddress,
  setSelectedDeliveryAddress,
} from "@/store/slices/deliverySlice";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { ScrollView, StyleSheet, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function CartScreen() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const insets = useSafeAreaInsets();

  const lines = useAppSelector(selectCartLines);
  const count = useAppSelector(selectCartCount);
  const subtotalMinor = useAppSelector(selectCartSubtotalMinor);
  const selectedAddress = useAppSelector(selectSelectedAddress);

  const [sheetOpen, setSheetOpen] = useState(false);
  const [locating, setLocating] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const fees = {};
  const totalMinor = cartTotalMinor(subtotalMinor, fees);

  // Redux DeliveryAddress → DeliveryMap's MapAddress shape.
  const mapAddress = useMemo(
    () =>
      selectedAddress
        ? {
            id: selectedAddress._id,
            label: selectedAddress.label,
            line: selectedAddress.details,
            lat: selectedAddress.latitude,
            lng: selectedAddress.longitude,
          }
        : null,
    [selectedAddress],
  );

  // The sheet already speaks the Redux shape — no transform needed.
  const sheetAddresses = useMemo(
    () => (selectedAddress ? [selectedAddress] : []),
    [selectedAddress],
  );

  /* ───────── Empty state ───────── */
  if (lines.length === 0) {
    return (
      <View style={[styles.emptyScreen, { paddingTop: insets.top }]}>
        <View style={styles.emptyIcon}>
          <Ionicons name="bag-outline" size={40} color={COLORS.textMuted} />
        </View>
        <AppText size="title" style={styles.emptyTitle}>
          Your basket is empty
        </AppText>
        <AppText size="label" style={styles.emptyText}>
          Add items from the menu to get started.
        </AppText>
        <TouchableOpacity
          style={styles.emptyCta}
          activeOpacity={0.85}
          onPress={() => router.back()}
        >
          <AppText size="label" style={styles.emptyCtaText}>
            Browse menu
          </AppText>
        </TouchableOpacity>
      </View>
    );
  }

  /* ───────── Cart ───────── */
  return (
    <View style={styles.screen}>
      {/* Header — in normal flow, below notch */}
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => router.back()}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <Ionicons name="chevron-back" size={22} color={COLORS.primary} />
        </TouchableOpacity>
        <AppText size="header">Your Basket</AppText>
      </View>

      {/* Scrollable content */}
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {lines.map((line) => (
          <CartItemRow
            key={line.key}
            line={line}
            onPress={() =>
              router.push({
                pathname: "/(screens)/menu-item-details",
                params: { id: line.itemId, categoryId: line.categoryId },
              })
            }
            onQuantityChange={(quantity) =>
              dispatch(setLineQuantity({ key: line.key, quantity }))
            }
            onRemove={() => dispatch(removeLine(line.key))}
          />
        ))}

        {mapAddress && (
          <DeliveryMap
            address={mapAddress}
            onAddressPress={() => setSheetOpen(true)}
          />
        )}

        <CartSummary
          subtotalMinor={subtotalMinor}
          totalMinor={totalMinor}
          {...fees}
        />
      </ScrollView>

      <CartCheckoutBar
        totalMinor={totalMinor}
        itemCount={count}
        onPress={() => router.push("/(screens)/checkout")}
      />

      {/*
        Sheet — sibling of ScrollView, child of root flex:1 view.
        Always mounted, driven by `visible`. This is the ONLY sheet in the tree.
      */}
      <DeliveryAddressSheet
        visible={sheetOpen}
        addresses={sheetAddresses}
        selectedId={selectedAddress?._id ?? null}
        locating={locating}
        deletingId={deletingId}
        onClose={() => setSheetOpen(false)}
        onSelect={(addr) => {
          dispatch(setSelectedDeliveryAddress(addr));
          setSheetOpen(false);
        }}
        onDelete={(id) => {
          // TODO: dispatch(deleteAddress(id)) once you add it to the slice
        }}
        onUseCurrentLocation={() => {
          // TODO: expo-location → dispatch(setSelectedDeliveryAddress(...))
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#fff" },

  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingBottom: 12,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F3F4F6",
  },

  scroll: { flex: 1 },
  content: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 160, // leaves room for sticky CartCheckoutBar
    gap: 12,
  },

  /* empty state */
  emptyScreen: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#fff",
    padding: 24,
  },
  emptyIcon: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: "#F3F4F6",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
  },
  emptyTitle: { color: COLORS.text, marginBottom: 6 },
  emptyText: { color: COLORS.textMuted, textAlign: "center", marginBottom: 24 },
  emptyCta: {
    paddingHorizontal: 28,
    height: 48,
    borderRadius: 14,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyCtaText: { color: "#fff" },
});
