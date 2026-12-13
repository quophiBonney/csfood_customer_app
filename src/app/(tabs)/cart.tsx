import CartCheckoutBar from "@/components/cart/CartCheckoutBar";
import CartItemRow from "@/components/cart/CartItemRow";
import CartSummary from "@/components/cart/CartSummary";
import LocationSheet from "@/components/location/LocationSheet";
import DeliveryMap from "@/components/map/DeliveryMap";
import type { DeliveryAddress as MapAddress } from "@/components/map/types";
import AppText from "@/constants/apptext";
import { COLORS } from "@/constants/colors";
import { useDeliveryAddress } from "@/hooks/useDeliveryAddress";
import { useAppDispatch, useAppSelector } from "@/store";
import {
  cartTotalMinor,
  removeLine,
  selectCartCount,
  selectCartLines,
  selectCartSubtotalMinor,
  setLineQuantity,
} from "@/store/slices/cartSlice";
import { selectSelectedAddress } from "@/store/slices/deliverySlice";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useCallback, useMemo } from "react";
import { ScrollView, StyleSheet, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

// Fields the database stores that the slice type may not declare.
type StoredAddressFields = Partial<{
  line1: string;
  line2: string;
  city: string;
  region: string;
  country: string;
}>;

export default function CartScreen() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const insets = useSafeAreaInsets();

  const lines = useAppSelector(selectCartLines);
  const count = useAppSelector(selectCartCount);
  const subtotalMinor = useAppSelector(selectCartSubtotalMinor);
  const selectedAddress = useAppSelector(selectSelectedAddress);

  // Same selection, persistence and location logic as Home, no auto-prompt here.
  const { openSheet, sheetProps } = useDeliveryAddress();

  const fees = {};
  const totalMinor = cartTotalMinor(subtotalMinor, fees);

  // Back that never dead-ends when there's no navigation history.
  const goBack = useCallback(() => {
    if (router.canGoBack()) router.back();
    else router.replace("/");
  }, [router]);

  // Redux address -> the shape DeliveryMap and AddressPill expect.
  // Coordinates may arrive as strings, so coerce before checking.
  const mapAddress = useMemo<MapAddress | null>(() => {
    if (!selectedAddress) return null;

    const lat = Number(selectedAddress.latitude);
    const lng = Number(selectedAddress.longitude);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;

    const stored = selectedAddress as typeof selectedAddress &
      StoredAddressFields;

    const line1 = stored.line1 ?? selectedAddress.details ?? "";

    return {
      id: selectedAddress._id,
      label: selectedAddress.label,
      line: selectedAddress.details ?? line1,
      line1,
      line2: stored.line2,
      city: stored.city ?? "",
      region: stored.region ?? "",
      country: stored.country ?? "",
      lat,
      lng,
    };
  }, [selectedAddress]);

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
          onPress={goBack}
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
      {/* Header, in normal flow below the notch */}
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={goBack}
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

        {mapAddress ? (
          <DeliveryMap address={mapAddress} onAddressPress={openSheet} />
        ) : (
          // No address yet, still give the user a way to open the sheet.
          <TouchableOpacity
            style={styles.noAddress}
            activeOpacity={0.85}
            onPress={openSheet}
            accessibilityRole="button"
            accessibilityLabel="Add delivery address"
          >
            <View style={styles.noAddressIcon}>
              <Ionicons
                name="location-outline"
                size={20}
                color={COLORS.primary}
              />
            </View>
            <View style={styles.noAddressBody}>
              <AppText size="label" style={{ color: COLORS.textMuted }}>
                Delivering to
              </AppText>
              <AppText size="label" style={{ color: COLORS.text }}>
                Add a delivery address
              </AppText>
            </View>
            <Ionicons name="chevron-down" size={20} color={COLORS.text} />
          </TouchableOpacity>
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

      {/* The only sheet in the tree, driven by the shared hook. */}
      <LocationSheet {...sheetProps} />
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

  /* no-address fallback */
  noAddress: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#F3F4F6",
    backgroundColor: "#FFF7ED",
  },
  noAddressIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
  },
  noAddressBody: { flex: 1 },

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
