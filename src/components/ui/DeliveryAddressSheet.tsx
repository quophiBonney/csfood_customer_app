import AppText from "@/constants/apptext";
import { COLORS } from "@/constants/colors";
import { Ionicons } from "@expo/vector-icons";
import BottomSheet, {
  BottomSheetBackdrop,
  BottomSheetScrollView,
  type BottomSheetBackdropProps,
} from "@gorhom/bottom-sheet";
import { memo, useCallback, useEffect, useMemo, useRef } from "react";
import {
  ActivityIndicator,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const MAX_VISIBLE = 3;

export type SheetAddress = {
  _id: string;
  label: string;
  details: string;
  createdAt?: string;
  updatedAt?: string;
};

type Props<A extends SheetAddress> = {
  visible: boolean;
  addresses: A[];
  selectedId: string | null;
  locating: boolean;
  deletingId: string | null;
  onClose: () => void;
  onSelect: (address: A) => void;
  onDelete: (addressId: string) => void;
  onUseCurrentLocation: () => void;
};

const timeOf = (a: SheetAddress) =>
  Date.parse(a.updatedAt ?? a.createdAt ?? "") || 0;

export default function DeliveryAddressSheet<A extends SheetAddress>({
  visible,
  addresses,
  selectedId,
  locating,
  deletingId,
  onClose,
  onSelect,
  onDelete,
  onUseCurrentLocation,
}: Props<A>) {
  const sheetRef = useRef<BottomSheet>(null);
  const insets = useSafeAreaInsets();

  /* Selected address first, then the most recent others, max 3 in total. */
  const recent = useMemo(() => {
    const sorted = [...addresses].sort((a, b) => timeOf(b) - timeOf(a));
    const selected = sorted.find((a) => a._id === selectedId);
    const others = sorted.filter((a) => a._id !== selectedId);
    return (selected ? [selected, ...others] : others).slice(0, MAX_VISIBLE);
  }, [addresses, selectedId]);

  const isEmpty = recent.length === 0;
  const snapPoints = useMemo(() => ["68%"], []);

  useEffect(() => {
    if (visible) sheetRef.current?.snapToIndex(0);
    else sheetRef.current?.close();
  }, [visible]);

  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop
        {...props}
        appearsOnIndex={0}
        disappearsOnIndex={-1}
        pressBehavior="close"
        opacity={0.4}
      />
    ),
    [],
  );

  return (
    <BottomSheet
      ref={sheetRef}
      index={-1}
      snapPoints={snapPoints}
      enableDynamicSizing={false}
      enablePanDownToClose
      backdropComponent={renderBackdrop}
      onChange={(index) => {
        if (index === -1) onClose();
      }}
      handleIndicatorStyle={styles.handle}
      backgroundStyle={styles.background}
    >
      <BottomSheetScrollView
        bounces={false}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + 16 },
        ]}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <AppText variant="bold" style={styles.title}>
              Deliver to
            </AppText>
            <AppText style={styles.subtitle}>
              {isEmpty
                ? "Add a location so we can deliver to you"
                : "Choose where your order should arrive"}
            </AppText>
          </View>
          <TouchableOpacity
            onPress={onClose}
            style={styles.closeBtn}
            activeOpacity={0.8}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Close"
          >
            <Ionicons name="close" size={18} color="#111827" />
          </TouchableOpacity>
        </View>

        {/* Addresses */}
        {isEmpty ? (
          <View style={styles.empty}>
            <View style={styles.emptyIcon}>
              <Ionicons name="location-outline" size={26} color="#6B7280" />
            </View>
            <AppText variant="bold" style={styles.emptyTitle}>
              No saved address yet
            </AppText>
            <AppText style={styles.emptyText}>
              Turn on location and we'll detect and save your delivery address.
            </AppText>
          </View>
        ) : (
          <View style={styles.list}>
            {recent.map((address) => (
              <AddressRow
                key={address._id}
                address={address}
                selected={address._id === selectedId}
                deleting={address._id === deletingId}
                onPress={() => onSelect(address)}
                onDelete={() => onDelete(address._id)}
              />
            ))}
          </View>
        )}

        {/* Primary action */}
        <TouchableOpacity
          style={[styles.cta, locating && styles.ctaBusy]}
          onPress={onUseCurrentLocation}
          disabled={locating}
          activeOpacity={0.85}
          accessibilityRole="button"
          accessibilityLabel="Use my current location"
        >
          {locating ? (
            <>
              <ActivityIndicator color="#fff" />
              <AppText variant="bold" style={styles.ctaText}>
                Detecting location…
              </AppText>
            </>
          ) : (
            <>
              <Ionicons name="locate" size={18} color="#fff" />
              <AppText variant="bold" style={styles.ctaText}>
                {isEmpty ? "Allow location" : "Use current location"}
              </AppText>
            </>
          )}
        </TouchableOpacity>
      </BottomSheetScrollView>
    </BottomSheet>
  );
}

const AddressRow = memo(function AddressRow({
  address,
  selected,
  deleting,
  onPress,
  onDelete,
}: {
  address: SheetAddress;
  selected: boolean;
  deleting: boolean;
  onPress: () => void;
  onDelete: () => void;
}) {
  const showLabel =
    !!address.label &&
    address.label.trim().toLowerCase() !== address.details.trim().toLowerCase();

  return (
    <View style={[styles.row, selected && styles.rowSelected]}>
      <TouchableOpacity
        style={styles.rowMain}
        onPress={onPress}
        activeOpacity={0.85}
        accessibilityRole="radio"
        accessibilityState={{ selected }}
        accessibilityLabel={`${address.label}, ${address.details}`}
      >
        <View style={[styles.pin, selected && styles.pinSelected]}>
          <Ionicons
            name={selected ? "location" : "location-outline"}
            size={18}
            color={selected ? "#fff" : "#6B7280"}
          />
        </View>

        <View style={styles.rowText}>
          {showLabel ? (
            <AppText variant="bold" style={styles.rowLabel} numberOfLines={1}>
              {address.label}
            </AppText>
          ) : null}
          <AppText style={styles.rowDetails} numberOfLines={2}>
            {address.details || address.label}
          </AppText>
        </View>

        {selected ? (
          <Ionicons name="checkmark-circle" size={22} color={COLORS.primary} />
        ) : null}
      </TouchableOpacity>

      <TouchableOpacity
        onPress={onDelete}
        disabled={deleting}
        hitSlop={8}
        style={styles.deleteBtn}
        activeOpacity={0.7}
        accessibilityRole="button"
        accessibilityLabel={`Remove ${address.label}`}
      >
        {deleting ? (
          <ActivityIndicator size="small" color="#DC2626" />
        ) : (
          <Ionicons name="trash-outline" size={18} color="#9CA3AF" />
        )}
      </TouchableOpacity>
    </View>
  );
});

const styles = StyleSheet.create({
  background: { borderTopLeftRadius: 28, borderTopRightRadius: 28 },
  handle: { width: 44, backgroundColor: "#E5E7EB" },
  content: { paddingHorizontal: 18, paddingTop: 6 },

  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    marginBottom: 16,
  },
  title: { fontSize: 20, color: "#111827" },
  subtitle: { fontSize: 13, color: "#6B7280", marginTop: 2 },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "#F3F4F6",
    alignItems: "center",
    justifyContent: "center",
  },

  list: { gap: 10, marginBottom: 18 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: "#EEF0F3",
  },
  rowSelected: { borderColor: COLORS.primary, backgroundColor: "#FAFAFB" },
  rowMain: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 14,
    paddingLeft: 14,
    paddingRight: 8,
  },
  pin: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#F3F4F6",
    alignItems: "center",
    justifyContent: "center",
  },
  pinSelected: { backgroundColor: COLORS.primary },
  rowText: { flex: 1 },
  rowLabel: { fontSize: 15, color: "#111827", marginBottom: 2 },
  rowDetails: { fontSize: 13, lineHeight: 18, color: "#6B7280" },
  deleteBtn: {
    width: 44,
    alignSelf: "stretch",
    alignItems: "center",
    justifyContent: "center",
  },

  empty: {
    alignItems: "center",
    paddingVertical: 18,
    paddingHorizontal: 12,
    marginBottom: 18,
  },
  emptyIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "#F3F4F6",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  emptyTitle: { fontSize: 16, color: "#111827", marginBottom: 4 },
  emptyText: {
    fontSize: 13,
    lineHeight: 19,
    color: "#6B7280",
    textAlign: "center",
  },

  cta: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    height: 52,
    borderRadius: 16,
    backgroundColor: COLORS.primary,
  },
  ctaBusy: { opacity: 0.8 },
  ctaText: { color: "#fff", fontSize: 15 },
});
