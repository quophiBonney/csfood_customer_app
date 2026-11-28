import AppText from "@/constants/apptext";
import { COLORS } from "@/constants/colors";
import { Ionicons } from "@expo/vector-icons";
import BottomSheet, {
  BottomSheetBackdrop,
  BottomSheetScrollView,
} from "@gorhom/bottom-sheet";
import { forwardRef, useCallback, useMemo, useState } from "react";
import { StyleSheet, TextInput, TouchableOpacity, View } from "react-native";
import type { DeliveryAddress } from "./types";

type Props = {
  addresses: DeliveryAddress[];
  selectedId: string;
  onSelect: (address: DeliveryAddress) => void;
  onUseCurrentLocation: () => void;
  onAddNew: () => void;
};

const AddressSheet = forwardRef<BottomSheet, Props>(
  (
    { addresses, selectedId, onSelect, onUseCurrentLocation, onAddNew },
    ref,
  ) => {
    const snapPoints = useMemo(() => ["62%", "92%"], []);
    const [query, setQuery] = useState("");

    const filtered = useMemo(() => {
      const q = query.trim().toLowerCase();
      if (!q) return addresses;
      return addresses.filter(
        (a) =>
          a.label.toLowerCase().includes(q) || a.line.toLowerCase().includes(q),
      );
    }, [addresses, query]);

    const renderBackdrop = useCallback(
      (props: any) => (
        <BottomSheetBackdrop
          {...props}
          disappearsOnIndex={-1}
          appearsOnIndex={0}
          opacity={0.5}
          pressBehavior="close"
        />
      ),
      [],
    );

    return (
      <BottomSheet
        ref={ref}
        index={-1}
        snapPoints={snapPoints}
        enablePanDownToClose
        backdropComponent={renderBackdrop}
        handleIndicatorStyle={styles.handle}
        backgroundStyle={styles.sheetBg}
      >
        <BottomSheetScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <AppText size="header2" style={styles.title}>
            Deliver to
          </AppText>
          <AppText size="label" style={styles.subtitle}>
            Choose where you want your order delivered.
          </AppText>

          <View style={styles.searchWrap}>
            <Ionicons name="search" size={18} color={COLORS.textMuted} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Search for area, street or landmark"
              placeholderTextColor="#9CA3AF"
              style={styles.searchInput}
              autoCorrect={false}
              returnKeyType="search"
            />
            {query.length > 0 && (
              <TouchableOpacity onPress={() => setQuery("")} hitSlop={8}>
                <Ionicons name="close-circle" size={18} color="#D1D5DB" />
              </TouchableOpacity>
            )}
          </View>

          <TouchableOpacity
            style={styles.currentBtn}
            activeOpacity={0.85}
            onPress={onUseCurrentLocation}
          >
            <View style={styles.currentIconWrap}>
              <Ionicons name="navigate" size={18} color={COLORS.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <AppText size="bonney" style={{ color: COLORS.primary }}>
                Use my current location
              </AppText>
              <AppText size="label" style={{ color: COLORS.textMuted }}>
                We'll detect your exact spot
              </AppText>
            </View>
            <Ionicons name="arrow-forward" size={18} color={COLORS.primary} />
          </TouchableOpacity>

          <AppText size="title" style={styles.sectionTitle}>
            Saved addresses
          </AppText>

          {filtered.length === 0 ? (
            <View style={styles.emptyWrap}>
              <Ionicons name="location-outline" size={32} color="#D1D5DB" />
              <AppText
                size="body"
                style={{ color: COLORS.textMuted, marginTop: 8 }}
              >
                No addresses match "{query}"
              </AppText>
            </View>
          ) : (
            filtered.map((addr) => {
              const active = addr.id === selectedId;
              return (
                <TouchableOpacity
                  key={addr.id}
                  onPress={() => onSelect(addr)}
                  activeOpacity={0.85}
                  style={[styles.row, active && styles.rowActive]}
                >
                  <View
                    style={[styles.rowIcon, active && styles.rowIconActive]}
                  >
                    <Ionicons
                      name={addr.icon ?? "location"}
                      size={18}
                      color={active ? COLORS.primary : COLORS.text}
                    />
                  </View>

                  <View style={{ flex: 1 }}>
                    <AppText
                      size="bonney"
                      style={{ color: COLORS.text }}
                      numberOfLines={1}
                    >
                      {addr.label}
                    </AppText>
                    <AppText
                      size="label"
                      style={{ color: COLORS.textMuted }}
                      numberOfLines={1}
                    >
                      {addr.line}
                    </AppText>
                  </View>

                  {active ? (
                    <View style={styles.check}>
                      <Ionicons name="checkmark" size={16} color="#fff" />
                    </View>
                  ) : (
                    <Ionicons
                      name="chevron-forward"
                      size={18}
                      color="#D1D5DB"
                    />
                  )}
                </TouchableOpacity>
              );
            })
          )}

          <TouchableOpacity
            style={styles.addBtn}
            activeOpacity={0.85}
            onPress={onAddNew}
          >
            <Ionicons name="add" size={20} color={COLORS.primary} />
            <AppText size="bonney" style={{ color: COLORS.primary }}>
              Add a new address
            </AppText>
          </TouchableOpacity>
        </BottomSheetScrollView>
      </BottomSheet>
    );
  },
);

AddressSheet.displayName = "AddressSheet";
export default AddressSheet;

const styles = StyleSheet.create({
  sheetBg: { backgroundColor: "#fff", borderRadius: 24 },
  handle: { backgroundColor: "#D1D5DB", width: 42, height: 4 },
  content: {
    paddingHorizontal: 20,
    paddingTop: 4,
    paddingBottom: 40,
    gap: 12,
  },
  title: { color: COLORS.text },
  subtitle: { color: COLORS.textMuted, marginTop: 2, marginBottom: 8 },

  searchWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 50,
    backgroundColor: "#fff",
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: COLORS.text,
    paddingVertical: 0,
  },

  currentBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    backgroundColor: "#FFF7ED",
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  currentIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
  },

  sectionTitle: { color: COLORS.text, marginTop: 8, marginBottom: 2 },

  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#F3F4F6",
    backgroundColor: "#fff",
  },
  rowActive: {
    borderColor: COLORS.primary,
    backgroundColor: "#FFF7ED",
  },
  rowIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#F9FAFB",
    alignItems: "center",
    justifyContent: "center",
  },
  rowIconActive: { backgroundColor: "#fff" },
  check: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
  },

  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    height: 50,
    borderRadius: 14,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: "#E5E7EB",
    marginTop: 4,
  },

  emptyWrap: {
    alignItems: "center",
    paddingVertical: 32,
  },
});
