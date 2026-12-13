import BranchPickerSheet from "@/components/branch/BranchPickerSheet";
import { CartSummary } from "@/components/cart";
import {
  PaymentMethodRow,
  PlaceOrderBar,
  SectionCard,
  type PaymentMethod,
} from "@/components/checkout";
import LoyaltyCardSheet, {
  type VerifiedLoyaltyCard,
} from "@/components/checkout/LoyaltyCardSheet";
import LocationSheet from "@/components/location/LocationSheet";
import DeliveryMap from "@/components/map/DeliveryMap";
import type { DeliveryAddress as MapAddress } from "@/components/map/types";
import AppText from "@/constants/apptext";
import { COLORS } from "@/constants/colors";
import { useDeliveryAddress } from "@/hooks/useDeliveryAddress";
import { useAppDispatch, useAppSelector } from "@/store";
import { fetchBranches, setSelectedBranch } from "@/store/slices/branchSlice";
import {
  cartTotalMinor,
  selectCartBranchId,
  selectCartLines,
  selectCartSubtotalMinor,
} from "@/store/slices/cartSlice";
import { selectSelectedAddress } from "@/store/slices/deliverySlice";
import { formatPrice } from "@/store/slices/menuSlice";
import {
  createOrder,
  type CreateOrderPayload,
} from "@/store/slices/orderSlice";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ScrollView, StyleSheet, TouchableOpacity, View } from "react-native";

const METHODS: PaymentMethod[] = [
  { id: "card", label: "Loyalty Card", icon: "card-outline" },
  { id: "wallet", label: "Mobile Money", icon: "wallet-outline" },
];

/**
 * In the app the loyalty card only verifies identity and applies the tier
 * discount — the order is still paid through Paystack. The card number is
 * sent separately as `loyaltyCardNumber`. (`"loyalty_card"` is the POS
 * method that settles the order immediately, so don't use it here.)
 */
const API_PAYMENT_METHOD: Record<
  string,
  NonNullable<CreateOrderPayload["paymentMethod"]>
> = {
  card: "paystack",
  wallet: "paystack",
};

type StoredAddressFields = Partial<{
  line1: string;
  line2: string;
  city: string;
  region: string;
  country: string;
}>;

/**
 * `cardNumber` now comes from VerifiedLoyaltyCard itself. The biometric
 * challenge fields are optional — send them only if the card sheet ever
 * starts returning them (both or neither; the API rejects a lone one).
 */
type LoyaltyProof = VerifiedLoyaltyCard & {
  nonce?: string;
  signature?: string;
};

const newKey = () =>
  `ck-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

export default function CheckoutScreen() {
  const router = useRouter();
  const dispatch = useAppDispatch();

  const lines = useAppSelector(selectCartLines);
  const branchId = useAppSelector(selectCartBranchId);
  const subtotalMinor = useAppSelector(selectCartSubtotalMinor);
  const selectedAddress = useAppSelector(selectSelectedAddress);
  const user = useAppSelector((s) => s.auth.user);
  const customer = useAppSelector((s) => s.auth.customer);

  const branches = useAppSelector((s) => s.branch.branches);
  const selectedBranch = useAppSelector((s) => s.branch.selectedBranch);
  const [branchSheetOpen, setBranchSheetOpen] = useState(false);

  const { openSheet, sheetProps } = useDeliveryAddress();

  const [paymentId, setPaymentId] = useState("card");
  const [note, setNote] = useState("");
  const [tip, setTip] = useState(0);
  const [loyalty, setLoyalty] = useState<VerifiedLoyaltyCard | null>(null);
  const [cardSheetOpen, setCardSheetOpen] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [orderError, setOrderError] = useState<string | null>(null);

  const keyRef = useRef<{ sig: string; key: string } | null>(null);

  /** Cart branch we've already synced into the branch slice. */
  const syncedCartBranchRef = useRef<string | null>(null);

  useEffect(() => {
    if (branches.length === 0) dispatch(fetchBranches());
  }, [dispatch, branches.length]);

  /*
   * Default the selected branch to the cart's branch — once per cart branch.
   * This must NOT depend on `selectedBranch`, otherwise it fires again as soon
   * as the user picks a different branch in the sheet and resets their choice.
   */
  useEffect(() => {
    if (!branchId || branches.length === 0) return;
    if (syncedCartBranchRef.current === branchId) return;
    const cartBranch = branches.find((b) => b._id === branchId);
    if (!cartBranch) return;
    syncedCartBranchRef.current = branchId;
    dispatch(setSelectedBranch(cartBranch));
  }, [branchId, branches, dispatch]);

  const currentBranch = useMemo(() => {
    if (selectedBranch) return selectedBranch;
    if (!branchId) return null;
    return branches.find((b) => b._id === branchId) ?? null;
  }, [selectedBranch, branchId, branches]);

  const fees = {};
  const cartTotal = cartTotalMinor(subtotalMinor, fees);
  const discountMinor = loyalty
    ? Math.round((subtotalMinor * loyalty.discountPercent) / 100)
    : 0;
  const totalMinor =
    Math.max(0, cartTotal - discountMinor) + Math.round(tip * 100);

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

  const handleSelectPayment = useCallback(
    (id: string) => {
      setPaymentId(id);
      if (id === "card") {
        if (!loyalty) setCardSheetOpen(true);
      } else {
        setLoyalty(null);
      }
    },
    [loyalty],
  );

  const handleVerified = useCallback((card: VerifiedLoyaltyCard) => {
    setLoyalty(card);
    setCardSheetOpen(false);
  }, []);

  const continueToPayment = async () => {
    if (placing) return;

    if (!selectedAddress) {
      openSheet();
      return;
    }
    if (!mapAddress) {
      setOrderError(
        "This address has no valid map location. Please choose another.",
      );
      openSheet();
      return;
    }

    if (paymentId === "card" && !loyalty) {
      setCardSheetOpen(true);
      return;
    }

    if (lines.length === 0) {
      setOrderError("Your cart is empty. Add an item to continue.");
      return;
    }

    const orderBranchId = selectedBranch?._id ?? branchId;
    if (!orderBranchId) {
      setOrderError("Please choose a branch to continue.");
      setBranchSheetOpen(true);
      return;
    }

    const proof = loyalty as LoyaltyProof | null;

    // The API requires exactly 16 digits for loyalty-card payments.
    const loyaltyCardNumber = (proof?.cardNumber ?? "").replace(/\D/g, "");
    if (paymentId === "card" && loyaltyCardNumber.length !== 16) {
      setLoyalty(null);
      setCardSheetOpen(true);
      return;
    }

    const recipientName = [customer?.firstName, customer?.lastName]
      .filter(Boolean)
      .join(" ")
      .trim();

    const payload: CreateOrderPayload = {
      branchId: orderBranchId,
      deliveryType: "delivery",
      items: lines.map((l) => ({
        menuItemId: l.itemId,
        quantity: l.quantity,
        ...(l.modifiers.length
          ? { modifierIds: l.modifiers.map((m) => m._id) }
          : {}),
      })),

      address: mapAddress.line,
      location: {
        type: "Point",
        coordinates: [mapAddress.lng, mapAddress.lat],
      },

      customerNote: note.trim() || undefined,
      receiptEmail: user?.email || undefined,
      recipientName: recipientName || undefined,
      recipientPhone: customer?.phone || undefined,

      paymentMethod: API_PAYMENT_METHOD[paymentId],

      ...(paymentId === "card" && proof
        ? {
            loyaltyCardNumber,
            // Biometric fields must be sent together or not at all.
            ...(proof.nonce && proof.signature
              ? {
                  biometricNonce: proof.nonce,
                  biometricSignature: proof.signature,
                }
              : {}),
          }
        : {}),
    };

    const sig = JSON.stringify(payload);
    if (keyRef.current?.sig !== sig) keyRef.current = { sig, key: newKey() };
    payload.idempotencyKey = keyRef.current.key;

    setPlacing(true);
    setOrderError(null);
    try {
      const order = await dispatch(createOrder(payload)).unwrap();
      keyRef.current = null;

      // Debug: the server's pricing is what actually gets charged.
      console.log("[checkout] order pricing", {
        clientTotalMinor: totalMinor,
        serverPricing: order.pricing,
      });

      router.push({
        pathname: "/(screens)/payment",
        params: { orderId: String(order._id), method: paymentId },
      });
    } catch (e: any) {
      console.warn("[checkout] createOrder rejected", e);
      setOrderError(
        typeof e === "string"
          ? e
          : (e?.message ?? "Could not place your order"),
      );
    } finally {
      setPlacing(false);
    }
  };

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.headerRow}>
          <View style={styles.headerLeft}>
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => router.back()}
              activeOpacity={0.8}
            >
              <Ionicons name="chevron-back" size={20} color={COLORS.primary} />
            </TouchableOpacity>
            <AppText size="header">Checkout</AppText>
          </View>

          <TouchableOpacity
            onPress={() => setBranchSheetOpen(true)}
            activeOpacity={0.8}
            style={styles.branchTrigger}
            accessibilityRole="button"
            accessibilityLabel={`Change branch, currently ${
              currentBranch?.name ?? "none selected"
            }`}
          >
            <AppText
              size="bonney"
              numberOfLines={1}
              style={styles.branchTriggerText}
            >
              {currentBranch?.name ?? "Branch"}
            </AppText>
            <Ionicons name="chevron-down" size={16} color={COLORS.primary} />
          </TouchableOpacity>
        </View>

        <SectionCard title="Deliver to">
          {mapAddress ? (
            <DeliveryMap address={mapAddress} onAddressPress={openSheet} />
          ) : (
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
        </SectionCard>

        <SectionCard title="Payment method">
          <PaymentMethodRow
            methods={METHODS}
            selectedId={paymentId}
            onSelect={handleSelectPayment}
          />
        </SectionCard>

        {loyalty ? (
          <View style={styles.discountRow}>
            <View style={styles.discountIcon}>
              <Ionicons
                name="shield-checkmark-outline"
                size={20}
                color={COLORS.primary}
              />
            </View>
            <View style={styles.discountBody}>
              <AppText size="label" style={{ color: COLORS.text }}>
                {loyalty.tierName} · {loyalty.discountPercent}% off
              </AppText>
              <AppText size="label" style={{ color: COLORS.textMuted }}>
                {loyalty.cardNumberMasked}
              </AppText>
            </View>
            <AppText size="label" style={{ color: COLORS.primary }}>
              - {formatPrice(discountMinor)}
            </AppText>
          </View>
        ) : null}

        <CartSummary
          subtotalMinor={subtotalMinor}
          totalMinor={totalMinor}
          {...fees}
        />

        {orderError ? (
          <AppText size="label" style={styles.error}>
            {orderError}
          </AppText>
        ) : null}
      </ScrollView>

      <PlaceOrderBar
        total={totalMinor / 100}
        onPress={continueToPayment}
        loading={placing}
        disabled={lines.length === 0}
      />

      <LocationSheet {...sheetProps} />

      <LoyaltyCardSheet
        visible={cardSheetOpen}
        onClose={() => setCardSheetOpen(false)}
        onVerified={handleVerified}
      />

      <BranchPickerSheet
        visible={branchSheetOpen}
        onClose={() => setBranchSheetOpen(false)}
        selectedId={currentBranch?._id ?? null}
        onSelect={() => {
          if (orderError?.includes("branch")) setOrderError(null);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#F9FAFB" },
  content: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 140,
    gap: 12,
  },

  headerRow: {
    marginTop: 20,
    marginBottom: 8,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  backButton: {
    height: 32,
    width: 32,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 16,
    backgroundColor: "rgba(252,165,165,0.6)",
  },
  branchTrigger: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: "#FFF1EC",
    maxWidth: 180,
  },
  branchTriggerText: {
    flexShrink: 1,
    maxWidth: 120,
    color: COLORS.primary,
    fontSize: 13,
    fontWeight: "700",
  },

  error: { color: "#DC2626", textAlign: "center" },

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

  discountRow: {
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
  discountIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
  },
  discountBody: { flex: 1 },
});
