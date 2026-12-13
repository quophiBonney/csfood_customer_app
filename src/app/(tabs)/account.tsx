// app/account/AccountScreen.tsx
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { SettingsRow } from "@/components/settings/SettingsRow";
import { SettingsSection } from "@/components/settings/SettingsSection";
import AppText from "@/constants/apptext";
import { useAppDispatch, useAppSelector } from "@/store";
import {
  deleteAccount,
  fetchCustomerProfile,
  listSessions,
  logoutUser,
  type AuthUser,
  type CustomerProfile,
} from "@/store/slices/authSlice";
import {
  selectLoyaltyCard,
  selectPointsBalance,
} from "@/store/slices/loyaltySlice";

/* ═══════════════════════════════════════════════════════════════
 * CONSTANTS
 * ═══════════════════════════════════════════════════════════════ */

const PALETTE = {
  bg: "#f7f8fc",
  surface: "#ffffff",
  text: "#0f172a",
  subtext: "#64748b",
  border: "#eef2f7",
  primary: "#4f46e5",
  success: "#16a34a",
  warning: "#f59e0b",
  danger: "#dc2626",
};

const MONO = Platform.select({
  ios: "Courier",
  android: "monospace",
  default: "monospace",
});

const CARD_PADDING = 20;
const APP_VERSION = "1.0.0";
const APP_BUILD = "100";
const PREFS_KEY = "@account_prefs_v1";

/* ═══════════════════════════════════════════════════════════════
 * PREFERENCES HOOK (local — no store changes needed)
 * ═══════════════════════════════════════════════════════════════ */

type Preferences = {
  biometricsEnabled: boolean;
  appLockEnabled: boolean;
  notificationsEnabled: boolean;
  darkMode: boolean;
};

function usePreferences() {
  const [prefs, setPrefs] = useState<Preferences>({
    biometricsEnabled: true,
    appLockEnabled: false,
    notificationsEnabled: true,
    darkMode: false,
  });
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(PREFS_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          setPrefs((p) => ({ ...p, ...parsed }));
        }
      } catch {
        /* ignore */
      }
      setLoaded(true);
    })();
  }, []);

  const set = useCallback(
    <K extends keyof Preferences>(key: K, value: Preferences[K]) => {
      setPrefs((prev) => {
        const next = { ...prev, [key]: value };
        AsyncStorage.setItem(PREFS_KEY, JSON.stringify(next)).catch(() => {});
        return next;
      });
      Haptics.selectionAsync().catch(() => {});
    },
    [],
  );

  return { prefs, loaded, set };
}

/* ═══════════════════════════════════════════════════════════════
 * HELPERS
 * ═══════════════════════════════════════════════════════════════ */

const fmtMonthYear = (value?: string | null) => {
  if (!value) return "—";
  const d = new Date(value);
  return Number.isNaN(d.getTime())
    ? "—"
    : d.toLocaleDateString(undefined, { month: "short", year: "numeric" });
};

const errText = (err: any, fallback = "Something went wrong") => {
  if (!err) return fallback;
  if (typeof err === "string") return err;
  return (
    err?.response?.data?.error?.message ||
    err?.response?.data?.message ||
    err?.message ||
    fallback
  );
};

/** Derives a displayable name from the customer profile, falling back to user. */
const displayName = (
  user: AuthUser | null,
  customer: CustomerProfile | null,
) => {
  const full =
    [customer?.firstName, customer?.lastName]
      .filter(Boolean)
      .join(" ")
      .trim() || "";
  if (full) return full;
  if (user?.email) return user.email.split("@")[0];
  return "Member";
};

const displayEmail = (
  user: AuthUser | null,
  customer: CustomerProfile | null,
) => customer?.email || user?.email || "—";

const displayPhone = (customer: CustomerProfile | null) =>
  customer?.phone || "";

function ProfileHeader({
  user,
  customer,
  loading,
  onEdit,
}: {
  user: AuthUser | null;
  customer: CustomerProfile | null;
  loading: boolean;
  onEdit: () => void;
}) {
  const card = useAppSelector(selectLoyaltyCard);
  const primary = card?.tier?.design?.primaryColor || "#4f46e5";
  const secondary = card?.tier?.design?.secondaryColor || "#1e1b4b";
  const tierName = card?.tier?.displayName || "Member";

  return (
    <View style={{ paddingHorizontal: CARD_PADDING, marginBottom: 16 }}></View>
  );
}

function StatPill({
  icon,
  label,
  value,
  color,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
  color: string;
}) {
  return (
    <View style={styles.statPill}>
      <View style={[styles.statIcon, { backgroundColor: `${color}18` }]}>
        <Ionicons name={icon} size={16} color={color} />
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={styles.statValue} numberOfLines={1}>
          {value}
        </Text>
        <Text style={styles.statLabel} numberOfLines={1}>
          {label}
        </Text>
      </View>
    </View>
  );
}

/* ═══════════════════════════════════════════════════════════════
 * DELETE ACCOUNT MODAL
 * ═══════════════════════════════════════════════════════════════ */

function DeleteAccountModal({
  visible,
  deleting,
  onCancel,
  onConfirm,
}: {
  visible: boolean;
  deleting: boolean;
  onCancel: () => void;
  onConfirm: (password: string) => Promise<void>;
}) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) {
      setPassword("");
      setError(null);
    }
  }, [visible]);

  const handle = async () => {
    setError(null);
    try {
      await onConfirm(password);
    } catch (e) {
      setError(errText(e, "Could not delete account"));
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1 }}
      >
        <Pressable style={styles.modalBackdrop} onPress={onCancel}>
          <Pressable style={styles.modalCard} onPress={() => {}}>
            <View style={{ alignItems: "center" }}>
              <View style={styles.modalIconWrap}>
                <Ionicons name="warning" size={28} color={PALETTE.danger} />
              </View>
            </View>

            <Text style={styles.modalTitle}>Delete your account?</Text>
            <Text style={styles.modalBody}>
              This is permanent. Your orders, loyalty points, card benefits and
              rewards will be lost forever.
            </Text>

            <Text style={styles.modalPrompt}>Confirm your password</Text>
            <TextInput
              value={password}
              onChangeText={setPassword}
              placeholder="Enter your password"
              placeholderTextColor="#cbd5e1"
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              style={styles.modalInput}
              editable={!deleting}
            />

            {error && (
              <Text
                style={{
                  fontSize: 12,
                  color: PALETTE.danger,
                  marginTop: 8,
                }}
              >
                {error}
              </Text>
            )}

            <View style={{ flexDirection: "row", gap: 10, marginTop: 18 }}>
              <Pressable
                onPress={onCancel}
                disabled={deleting}
                style={({ pressed }) => [
                  styles.modalSecondaryButton,
                  { flex: 1, opacity: pressed ? 0.85 : 1 },
                ]}
              >
                <Text style={styles.modalSecondaryText}>Cancel</Text>
              </Pressable>
              <Pressable
                onPress={handle}
                disabled={!password || deleting}
                style={({ pressed }) => [
                  styles.modalDangerButton,
                  {
                    flex: 1,
                    opacity: !password || deleting ? 0.4 : pressed ? 0.9 : 1,
                  },
                ]}
              >
                {deleting ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.modalDangerText}>Delete forever</Text>
                )}
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
}

/* ═══════════════════════════════════════════════════════════════
 * MAIN SCREEN
 * ═══════════════════════════════════════════════════════════════ */

type Props = {
  onNavigate?: (route: string, params?: Record<string, any>) => void;
  onSignOut?: () => void | Promise<void>;
  onDeleteAccount?: () => void | Promise<void>;
};

export default function AccountScreen({
  onNavigate,
  onSignOut,
  onDeleteAccount,
}: Props) {
  const insets = useSafeAreaInsets();
  const dispatch = useAppDispatch();
  const user = useAppSelector((s) => s.auth.user);
  const customer = useAppSelector((s) => s.auth.customer);
  const customerStatus = useAppSelector((s) => s.auth.customerStatus);
  const addresses = useAppSelector((s) => s.auth.addresses);
  const sessions = useAppSelector((s) => s.auth.sessions);
  const sessionsLoading = useAppSelector((s) => s.auth.sessionsLoading);
  const lastError = useAppSelector((s) => s.auth.lastError);

  /* ── Loyalty slice ───────────────────────────────────────── */
  const card = useAppSelector(selectLoyaltyCard);
  const points = useAppSelector(selectPointsBalance);

  const router = useRouter();

  /* ── Local preferences ───────────────────────────────────── */
  const { prefs, set: setPref } = usePreferences();

  const [deleteVisible, setDeleteVisible] = useState(false);
  const [deleting, setDeleting] = useState(false);

  /* ── One-shot fetches on mount ───────────────────────────── */
  const didFetchCustomer = useRef(false);
  useEffect(() => {
    if (didFetchCustomer.current) return;
    didFetchCustomer.current = true;
    if (!customer || customerStatus === "idle") {
      dispatch(fetchCustomerProfile());
    }
  }, [dispatch, customer, customerStatus]);

  const didFetchSessions = useRef(false);
  useEffect(() => {
    if (didFetchSessions.current) return;
    didFetchSessions.current = true;
    if (sessions.length === 0 && !sessionsLoading) {
      dispatch(listSessions());
    }
  }, [dispatch, sessions.length, sessionsLoading]);

  /* ── Derived values ──────────────────────────────────────── */
  const isCustomer = useMemo(() => {
    if (!user) return false;
    if (user.type === "customer") return true;
    // Fall back: non-org-wide users without an admin permission set are
    // effectively customers in the consumer app.
    if (user.isOrgWide) return false;
    if (user.permissions && user.permissions.length > 0) return false;
    return true;
  }, [user]);

  const isVerified = useMemo(
    () => Boolean(user?.emailVerifiedAt) || Boolean(customer?.emailVerified),
    [user?.emailVerifiedAt, customer?.emailVerified],
  );

  const needsVerification = useMemo(
    () => user?.status === "pending_verification" || !isVerified,
    [user?.status, isVerified],
  );

  const loyaltyPrimary = card?.tier?.design?.primaryColor || PALETTE.primary;

  /* ── Handlers ────────────────────────────────────────────── */

  const confirmSignOut = useCallback(() => {
    Alert.alert(
      "Sign out?",
      "You'll need to sign in again to access your account.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Sign out",
          style: "destructive",
          onPress: async () => {
            await Haptics.notificationAsync(
              Haptics.NotificationFeedbackType.Warning,
            ).catch(() => {});
            await dispatch(logoutUser());
            await onSignOut?.();
          },
        },
      ],
    );
  }, [dispatch, onSignOut]);

  const performDelete = useCallback(
    async (password: string) => {
      setDeleting(true);
      try {
        await dispatch(deleteAccount({ password })).unwrap();
        setDeleteVisible(false);
        await Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Success,
        ).catch(() => {});
        await onDeleteAccount?.();
      } finally {
        setDeleting(false);
      }
    },
    [dispatch, onDeleteAccount],
  );

  const handleNavigate = useCallback(
    (route: string, params?: Record<string, any>) => {
      Haptics.selectionAsync().catch(() => {});
      onNavigate?.(route, params);
    },
    [onNavigate],
  );

  const customerLoading = customerStatus === "loading" && !customer;

  /* ── Render ──────────────────────────────────────────────── */

  return (
    <View style={{ flex: 1, backgroundColor: PALETTE.bg }}>
      <ScrollView
        contentContainerStyle={{
          paddingTop: insets.top + 16,
          paddingBottom: insets.bottom + 40,
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* Title */}
        <View style={{ paddingHorizontal: CARD_PADDING, marginBottom: 16 }}>
          <AppText size="header" style={styles.screenTitle}>
            Account
          </AppText>
          <AppText>Manage your profile, security and preferences</AppText>
        </View>

        {/* Session-level error (e.g. failed customer fetch) */}
        {lastError && !customerLoading && (
          <View
            style={{
              marginHorizontal: CARD_PADDING,
              marginBottom: 16,
              backgroundColor: "#fef2f2",
              borderRadius: 12,
              padding: 12,
              borderWidth: 1,
              borderColor: "#fecaca",
            }}
          >
            <Text style={{ fontSize: 12, color: PALETTE.danger }}>
              {lastError.message}
            </Text>
          </View>
        )}

        {/* Profile */}
        <ProfileHeader
          user={user}
          customer={customer}
          loading={customerLoading}
          onEdit={() => handleNavigate("PersonalInfo")}
        />

        {/* Verification banner */}

        {/* ACCOUNT */}
        <SettingsSection title="Account">
          <SettingsRow
            icon="person-outline"
            label="Personal information"
            hint={
              customerLoading
                ? "Loading…"
                : [customer?.firstName, customer?.lastName]
                    .filter(Boolean)
                    .join(" ") || "Add your name"
            }
            onPress={() => handleNavigate("PersonalInfo")}
          />
          <SettingsRow
            icon="call-outline"
            iconColor={PALETTE.success}
            label="Phone number"
            value={displayPhone(customer) || "Not set"}
            onPress={() => handleNavigate("ChangePhone")}
          />
          <SettingsRow
            icon="lock-closed-outline"
            iconColor={PALETTE.warning}
            label="Change password"
            onPress={() => handleNavigate("ChangePassword")}
          />
        </SettingsSection>

        {/* LOYALTY — customers only */}
        {isCustomer && (
          <SettingsSection title="Loyalty">
            <SettingsRow
              icon="card-outline"
              iconColor={loyaltyPrimary}
              label="My loyalty card"
              value={card?.tier?.displayName || "Not issued"}
              onPress={() => router.push("/(screens)/loyaltycard")}
            />
            <SettingsRow
              icon="star-outline"
              iconColor={PALETTE.warning}
              label="Points history"
              value={`${points.toLocaleString()} pts`}
              onPress={() => handleNavigate("PointsHistory")}
            />
            <SettingsRow
              icon="gift-outline"
              iconColor="#ec4899"
              label="Rewards & claims"
              onPress={() => handleNavigate("Rewards")}
            />
          </SettingsSection>
        )}

        {/* ADDRESSES — customers only */}
        {isCustomer && (
          <SettingsSection title="Addresses">
            <SettingsRow
              icon="location-outline"
              iconColor="#0891b2"
              label="Delivery addresses"
              value={
                addresses.length === 0
                  ? "None yet"
                  : `${addresses.length} saved`
              }
              onPress={() => handleNavigate("Addresses")}
            />
          </SettingsSection>
        )}

        {/* SECURITY */}
        <SettingsSection title="Security">
          <SettingsRow
            icon="finger-print-outline"
            iconColor={PALETTE.success}
            label="Biometric login"
            hint="Use Face ID or fingerprint"
            rightType="switch"
            switchValue={prefs.biometricsEnabled}
            onSwitchChange={(v) => setPref("biometricsEnabled", v)}
          />
          <SettingsRow
            icon="phone-portrait-outline"
            iconColor="#6366f1"
            label="Trusted devices"
            value={
              sessionsLoading
                ? "…"
                : sessions.length === 0
                  ? "Manage"
                  : `${sessions.length} active`
            }
            onPress={() => handleNavigate("TrustedDevices")}
          />
        </SettingsSection>

        {/* PREFERENCES */}
        <SettingsSection title="Preferences">
          <SettingsRow
            icon="notifications-outline"
            iconColor="#ec4899"
            label="Push notifications"
            rightType="switch"
            switchValue={prefs.notificationsEnabled}
            onSwitchChange={(v) => setPref("notificationsEnabled", v)}
          />
          <SettingsRow
            icon="language-outline"
            iconColor="#0891b2"
            label="Language"
            value="English"
            onPress={() => handleNavigate("Language")}
          />
        </SettingsSection>

        {/* SUPPORT & ABOUT */}
        <SettingsSection title="Support & about">
          <SettingsRow
            icon="chatbubble-outline"
            iconColor="#0891b2"
            label="Contact support"
            onPress={() => handleNavigate("Contact")}
          />
          <SettingsRow
            icon="shield-outline"
            iconColor={PALETTE.subtext}
            label="Privacy policy"
            onPress={() => handleNavigate("Privacy")}
          />
          <SettingsRow
            icon="information-circle-outline"
            iconColor={PALETTE.subtext}
            label="App version"
            value={`${APP_VERSION} (${APP_BUILD})`}
            rightType="none"
          />
        </SettingsSection>

        {/* DANGER ZONE */}
        <SettingsSection title="Danger zone" titleColor={PALETTE.danger}>
          <SettingsRow
            icon="log-out-outline"
            iconColor={PALETTE.danger}
            label="Sign out"
            onPress={confirmSignOut}
            danger
          />
          {isCustomer && (
            <SettingsRow
              icon="trash-outline"
              iconColor={PALETTE.danger}
              label="Delete account"
              hint="Permanently removes your data"
              onPress={() => setDeleteVisible(true)}
              danger
            />
          )}
        </SettingsSection>

        <Text style={styles.footer}>
          v{APP_VERSION} (build {APP_BUILD})
        </Text>
      </ScrollView>

      <DeleteAccountModal
        visible={deleteVisible}
        deleting={deleting}
        onCancel={() => setDeleteVisible(false)}
        onConfirm={performDelete}
      />
    </View>
  );
}

/* ═══════════════════════════════════════════════════════════════
 * STYLES
 * ═══════════════════════════════════════════════════════════════ */

const styles = StyleSheet.create({
  screenTitle: {
    fontSize: 26,
    fontWeight: "900",
    color: PALETTE.text,
    letterSpacing: -0.4,
  },
  screenSubtitle: {
    fontSize: 13,
    color: PALETTE.subtext,
    marginTop: 2,
  },

  /* Profile card */
  profileCard: {
    borderRadius: 20,
    padding: 20,
    overflow: "hidden",
    shadowColor: PALETTE.primary,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.28,
    shadowRadius: 20,
    elevation: 8,
  },
  profileGlowLg: {
    position: "absolute",
    right: -50,
    top: -60,
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: "rgba(255,255,255,0.09)",
  },
  profileGlowSm: {
    position: "absolute",
    right: 30,
    bottom: -50,
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: "rgba(255,255,255,0.06)",
  },
  avatarEditBadge: {
    position: "absolute",
    right: -2,
    bottom: -2,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
  },
  profileName: {
    color: "#fff",
    fontSize: 20,
    fontWeight: "900",
    letterSpacing: -0.3,
  },
  profileEmail: {
    color: "#fff",
    opacity: 0.88,
    fontSize: 13,
    marginTop: 2,
  },
  profilePhone: {
    color: "#fff",
    opacity: 0.75,
    fontSize: 12,
    marginTop: 1,
  },
  profileMetaRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 18,
  },
  tierChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(255,255,255,0.18)",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  tierChipText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 12,
  },
  memberSince: {
    color: "#fff",
    opacity: 0.7,
    fontSize: 11,
  },

  /* Quick stats */
  quickStatsRow: {
    flexDirection: "row",
    paddingHorizontal: CARD_PADDING,
    gap: 10,
    marginBottom: 20,
  },
  statPill: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 12,
    backgroundColor: PALETTE.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: PALETTE.border,
  },
  statIcon: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  statValue: {
    fontSize: 13,
    fontWeight: "800",
    color: PALETTE.text,
  },
  statLabel: {
    fontSize: 10,
    color: PALETTE.subtext,
    marginTop: 1,
    textTransform: "uppercase",
    letterSpacing: 0.6,
    fontWeight: "600",
  },

  /* Footer */
  footer: {
    textAlign: "center",
    color: PALETTE.subtext,
    fontSize: 11,
    marginTop: 8,
  },

  /* Delete modal */
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(15,23,42,0.55)",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  modalCard: {
    width: "100%",
    maxWidth: 380,
    backgroundColor: PALETTE.surface,
    borderRadius: 20,
    padding: 24,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 0.3,
    shadowRadius: 30,
    elevation: 15,
  },
  modalIconWrap: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "#fef2f2",
    alignItems: "center",
    justifyContent: "center",
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: PALETTE.text,
    textAlign: "center",
    marginTop: 14,
  },
  modalBody: {
    fontSize: 13,
    color: PALETTE.subtext,
    textAlign: "center",
    marginTop: 8,
    lineHeight: 19,
  },
  modalPrompt: {
    fontSize: 12,
    color: PALETTE.text,
    fontWeight: "600",
    marginTop: 18,
  },
  modalInput: {
    marginTop: 8,
    borderWidth: 1.5,
    borderColor: PALETTE.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    color: PALETTE.text,
  },
  modalSecondaryButton: {
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
    borderWidth: 1.5,
    borderColor: "#e2e8f0",
  },
  modalSecondaryText: {
    color: PALETTE.text,
    fontWeight: "700",
    fontSize: 14,
  },
  modalDangerButton: {
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
    backgroundColor: PALETTE.danger,
  },
  modalDangerText: {
    color: "#fff",
    fontWeight: "800",
    fontSize: 14,
  },
});
