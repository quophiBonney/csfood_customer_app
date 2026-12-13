// components/branch/BranchPickerSheet.tsx
import { Ionicons } from "@expo/vector-icons";
import * as Location from "expo-location";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Dimensions,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";

import AppText from "@/constants/apptext";
import { COLORS } from "@/constants/colors";
import { useAppDispatch, useAppSelector } from "@/store";
import {
  type BranchItem,
  fetchBranches,
  setSelectedBranch,
} from "@/store/slices/branchSlice";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

const CARD_WIDTH = Math.min(300, SCREEN_WIDTH * 0.78);
const CARD_GAP = 35;
const LIST_PADDING = 16;

type Props = {
  visible: boolean;
  onClose: () => void;
  onSelect?: (branch: BranchItem) => void;
  /** Override the "selected" indicator; defaults to the branch slice. */
  selectedId?: string | null;
};

/* ── Helpers ─────────────────────────────────────────────────── */

function branchAddressLine(branch: BranchItem): string {
  const raw = (branch as any)?.address as unknown;
  if (!raw) return branch.city || "";
  if (typeof raw === "string") return raw;
  if (typeof raw === "object" && raw !== null) {
    const a = raw as Record<string, unknown>;
    const parts = [a.street, a.area, a.city, a.region, a.country].filter(
      (v): v is string => typeof v === "string" && v.trim().length > 0,
    );
    if (parts.length) return parts.join(", ");
  }
  return branch.city || "";
}

/** GeoJSON stores coordinates as [longitude, latitude]. */
function branchCoords(
  branch: BranchItem,
): { latitude: number; longitude: number } | null {
  const coords = branch.location?.coordinates;
  if (!Array.isArray(coords) || coords.length < 2) return null;
  const [lon, lat] = coords;
  if (!Number.isFinite(lon) || !Number.isFinite(lat)) return null;
  return { latitude: lat, longitude: lon };
}

function distanceKm(
  from: { latitude: number; longitude: number } | null,
  branch: BranchItem,
): number | null {
  if (!from) return null;
  const target = branchCoords(branch);
  if (!target) return null;
  const { latitude: lat, longitude: lon } = target;

  const R = 6371;
  const dLat = ((lat - from.latitude) * Math.PI) / 180;
  const dLon = ((lon - from.longitude) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((from.latitude * Math.PI) / 180) *
      Math.cos((lat * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function formatDistance(km: number | null): string | null {
  if (km === null) return null;
  if (km < 1) return `${Math.max(10, Math.round((km * 1000) / 10) * 10)} m`;
  return `${km.toFixed(1)} km`;
}

function formatCoord(value: number): string {
  return value.toFixed(5);
}

/* ── Component ───────────────────────────────────────────────── */

export default function BranchPickerSheet({
  visible,
  onClose,
  onSelect,
  selectedId,
}: Props) {
  const dispatch = useAppDispatch();

  const branches = useAppSelector((s) => s.branch.branches);
  const loading = useAppSelector((s) => s.branch.loading);
  const sliceSelectedId = useAppSelector(
    (s) => s.branch.selectedBranch?._id ?? null,
  );

  const activeId = selectedId ?? sliceSelectedId;

  const [userLocation, setUserLocation] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);
  const [locating, setLocating] = useState(false);

  /* Load branches when first opened. */
  useEffect(() => {
    if (!visible) return;
    if (branches.length === 0 && !loading) {
      dispatch(fetchBranches());
    }
  }, [visible, branches.length, loading, dispatch]);

  /* Grab user location once per session. */
  useEffect(() => {
    if (!visible || userLocation || locating) return;
    let mounted = true;
    setLocating(true);
    (async () => {
      try {
        const { status } = await Location.getForegroundPermissionsAsync();
        const granted =
          status === "granted" ||
          (await Location.requestForegroundPermissionsAsync()).status ===
            "granted";
        if (!granted) return;
        const loc = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        if (!mounted) return;
        setUserLocation({
          latitude: loc.coords.latitude,
          longitude: loc.coords.longitude,
        });
      } catch {
        /* ignore */
      } finally {
        if (mounted) setLocating(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [visible, userLocation, locating]);

  /* Sort by distance, then by name so the list stays stable. */
  const rows = useMemo(() => {
    return branches
      .map((branch) => ({
        branch,
        distance: distanceKm(userLocation, branch),
        coords: branchCoords(branch),
      }))
      .sort((a, b) => {
        if (a.distance === null && b.distance === null) {
          return a.branch.name.localeCompare(b.branch.name);
        }
        if (a.distance === null) return 1;
        if (b.distance === null) return -1;
        return a.distance - b.distance;
      });
  }, [branches, userLocation]);

  const nearestId =
    rows[0]?.distance !== null && rows[0]?.distance !== undefined
      ? rows[0].branch._id
      : null;

  const handleSelect = useCallback(
    (branch: BranchItem) => {
      dispatch(setSelectedBranch(branch));
      onSelect?.(branch);
      onClose();
    },
    [dispatch, onSelect, onClose],
  );

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.sheet} onPress={() => {}}>
          <View style={styles.handle} />

          {/* Header */}
          <View style={styles.header}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <AppText size="bonney" style={styles.title}>
                Choose a branch
              </AppText>
              <AppText size="label" style={styles.subtitle} numberOfLines={2}>
                {userLocation
                  ? "Sorted by nearest to you. Swipe to see more."
                  : "Select where your order will be prepared."}
              </AppText>
            </View>
            <TouchableOpacity
              onPress={onClose}
              hitSlop={10}
              style={styles.close}
              activeOpacity={0.8}
            >
              <Ionicons name="close" size={18} color={COLORS.text} />
            </TouchableOpacity>
          </View>

          {/* Body */}
          <View style={{ marginBottom: 40 }}>
            {loading && branches.length === 0 ? (
              <View style={styles.state}>
                <ActivityIndicator size="small" color={COLORS.primary} />
                <AppText size="label" style={styles.stateText}>
                  Loading branches...
                </AppText>
              </View>
            ) : rows.length === 0 ? (
              <View style={styles.state}>
                <Ionicons name="storefront-outline" size={28} color="#94A3B8" />
                <AppText size="label" style={styles.stateText}>
                  No branches available right now.
                </AppText>
              </View>
            ) : (
              <ScrollView
                horizontal
                style={styles.scroll}
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.list}
                snapToInterval={CARD_WIDTH + CARD_GAP}
                snapToAlignment="start"
                decelerationRate="fast"
              >
                {rows.map(({ branch, distance, coords }) => {
                  const isSelected = branch._id === activeId;
                  const isNearest = branch._id === nearestId;
                  const isOpen =
                    branch.operationalStatus &&
                    branch.operationalStatus === "open";
                  const distanceText = formatDistance(distance);
                  const address = branchAddressLine(branch);

                  return (
                    <Pressable
                      key={branch._id}
                      onPress={() => handleSelect(branch)}
                      style={({ pressed }) => [
                        styles.card,
                        isSelected && styles.cardSelected,
                        pressed && { opacity: 0.9 },
                      ]}
                    >
                      {/* Top: icon + check */}
                      <View style={styles.cardTop}>
                        <View style={styles.rowTop}>
                          <AppText
                            size="label"
                            style={styles.rowName}
                            numberOfLines={1}
                          >
                            {branch.name}
                          </AppText>
                          {isNearest && (
                            <View style={styles.nearestChip}>
                              <Ionicons name="navigate" size={9} color="#fff" />
                              <AppText
                                size="label"
                                style={styles.nearestChipText}
                              >
                                Nearest
                              </AppText>
                            </View>
                          )}
                        </View>
                        <View
                          style={[
                            styles.check,
                            isSelected && styles.checkActive,
                          ]}
                        >
                          {isSelected && (
                            <Ionicons name="checkmark" size={14} color="#fff" />
                          )}
                        </View>
                      </View>

                      {/* Name + nearest chip */}

                      {/* Address */}
                      {address ? (
                        <AppText
                          size="label"
                          style={styles.rowAddress}
                          className="w-44"
                          numberOfLines={2}
                        >
                          {address}
                        </AppText>
                      ) : null}

                      {/* Distance + status */}
                      <View style={styles.rowMeta}>
                        {distanceText ? (
                          <View style={styles.metaItem}>
                            <Ionicons
                              name="navigate-outline"
                              size={11}
                              color="#94A3B8"
                            />
                            <AppText size="label" style={styles.metaText}>
                              {distanceText}
                            </AppText>
                          </View>
                        ) : null}
                        <View style={styles.metaItem}>
                          <View
                            style={[
                              styles.statusDot,
                              {
                                backgroundColor: isOpen ? "#16A34A" : "#DC2626",
                              },
                            ]}
                          />
                          <AppText
                            size="label"
                            style={[
                              styles.metaText,
                              { color: isOpen ? "#16A34A" : "#DC2626" },
                            ]}
                          >
                            {isOpen ? "Open" : "Closed"}
                          </AppText>
                        </View>
                      </View>

                      {/* Latitude / longitude */}
                      {/* <View style={styles.coordsBox}>
                      <Ionicons
                        name="location-outline"
                        size={12}
                        color="#64748B"
                      />
                      {coords ? (
                        <AppText
                          size="label"
                          style={styles.coordsText}
                          numberOfLines={1}
                        >
                          Lat {formatCoord(coords.latitude)} · Lng{" "}
                          {formatCoord(coords.longitude)}
                        </AppText>
                      ) : (
                        <AppText size="label" style={styles.coordsText}>
                          Coordinates unavailable
                        </AppText>
                      )}
                    </View> */}
                    </Pressable>
                  );
                })}
              </ScrollView>
            )}
          </View>

          {/* Footer hint when location is unavailable */}
          {!userLocation && !locating && branches.length > 0 && (
            <View style={styles.footer}>
              <Ionicons
                name="information-circle-outline"
                size={14}
                color="#64748B"
              />
              <AppText size="label" style={styles.footerText}>
                Turn on location to see distances.
              </AppText>
            </View>
          )}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

/* ── Styles ──────────────────────────────────────────────────── */

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(15,23,42,0.45)",
  },
  sheet: {
    backgroundColor: "#fff",
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingTop: 10,
    paddingBottom: 24,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 24,
  },
  handle: {
    width: 44,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#E2E8F0",
    alignSelf: "center",
    marginBottom: 16,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 20,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  headerIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "#FFF1EC",
    alignItems: "center",
    justifyContent: "center",
  },
  title: { fontSize: 17, color: COLORS.text, marginBottom: 2 },
  subtitle: { fontSize: 12, color: "#64748B" },
  close: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "#F1F5F9",
    alignItems: "center",
    justifyContent: "center",
  },
  state: {
    paddingVertical: 40,
    alignItems: "center",
    gap: 10,
  },
  stateText: { fontSize: 13, color: "#64748B" },

  /* Horizontal list */
  scroll: {
    flexGrow: 0,
  },
  list: {
    paddingHorizontal: LIST_PADDING,
    paddingTop: 14,
    paddingBottom: 4,
    gap: CARD_GAP,
  },
  card: {
    width: CARD_WIDTH,
    padding: 14,
    borderRadius: 18,
    backgroundColor: "#fff",
    borderWidth: 1.5,
    borderColor: "#EEF2F7",
  },
  cardSelected: {
    borderColor: COLORS.primary,
    backgroundColor: "#FFF8F5",
  },
  cardTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  rowIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "#FFF1EC",
    alignItems: "center",
    justifyContent: "center",
  },
  rowIconSelected: {
    backgroundColor: COLORS.primary,
  },
  rowTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 2,
  },
  rowName: {
    flexShrink: 1,
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.text,
  },
  nearestChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: COLORS.primary,
  },
  nearestChipText: { color: "#fff", fontSize: 9, fontWeight: "700" },
  rowAddress: {
    fontSize: 11.5,
    lineHeight: 15,
    color: "#64748B",
    marginBottom: 8,
    minHeight: 30,
  },
  rowMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 10,
  },
  metaItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  metaText: { fontSize: 11, color: "#94A3B8" },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  coordsBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: "#F8FAFC",
    marginBottom: 40,
  },
  coordsText: { flexShrink: 1, fontSize: 11, color: "#64748B" },
  check: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: "#CBD5E1",
    alignItems: "center",
    justifyContent: "center",
  },
  checkActive: {
    backgroundColor: "#16A34A",
    borderColor: "#16A34A",
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 20,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
    marginTop: 8,
  },
  footerText: { fontSize: 11, color: "#64748B" },
});
