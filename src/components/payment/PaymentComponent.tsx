// components/PaymentScreen.tsx
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { WebView, WebViewNavigation } from "react-native-webview";

import { useAppDispatch, useAppSelector } from "@/store";
import {
  clearCheckout,
  clearVerification,
  initializePayment,
  selectCheckout,
  selectInitError,
  selectInitializing,
  selectVerifyError,
  selectVerifying,
  verifyPayment,
  type PaymentVerification,
} from "@/store/slices/paymentSlice";

/* ────────────────────────────────────────────────────────────────
 * Props
 * ──────────────────────────────────────────────────────────────── */

export type PaymentScreenCheckout = {
  reference: string;
  authorizationUrl: string;
  amountMinor: number;
  currency: string;
};

export type PaymentScreenRow = {
  label: string;
  value: string;
  mono?: boolean;
  bold?: boolean;
  hint?: string;
};

export type PaymentScreenProps = {
  visible: boolean;

  /** Pre-built checkout (e.g. from loyalty `startApplication`). */
  checkout?: PaymentScreenCheckout | null;

  /** Or initialize from an order — the screen dispatches `initializePayment`. */
  orderId?: string;
  callbackUrl?: string;

  title?: string;
  subtitle?: string;
  rows?: PaymentScreenRow[];

  onSuccess: (
    verification: PaymentVerification,
    reference: string,
  ) => void | Promise<void>;
  onCancel: () => void;
  onError?: (error: string) => void;
};

/* ────────────────────────────────────────────────────────────────
 * Palette / helpers
 * ──────────────────────────────────────────────────────────────── */

const PALETTE = {
  bg: "#f7f8fc",
  surface: "#ffffff",
  text: "#0f172a",
  subtext: "#64748b",
  border: "#eef2f7",
  primary: "#4f46e5",
  success: "#16a34a",
  danger: "#dc2626",
};

const MONO = Platform.select({
  ios: "Courier",
  android: "monospace",
  default: "monospace",
});

const fmtMoney = (minor?: number | null, currency = "GHS") => {
  const amount = Number(minor ?? 0) / 100;
  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency,
      minimumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
};

type Phase = "idle" | "initializing" | "ready" | "verifying" | "error";

export function PaymentComponent({
  visible,
  checkout,
  orderId,
  callbackUrl,
  title = "Secure payment",
  subtitle,
  rows = [],
  onSuccess,
  onCancel,
  onError,
}: PaymentScreenProps) {
  const insets = useSafeAreaInsets();
  const dispatch = useAppDispatch();

  const sliceCheckout = useAppSelector(selectCheckout);
  const initializing = useAppSelector(selectInitializing);
  const initError = useAppSelector(selectInitError);
  const verifying = useAppSelector(selectVerifying);
  const verifyError = useAppSelector(selectVerifyError);

  const [phase, setPhase] = useState<Phase>("idle");
  const [activeCheckout, setActiveCheckout] =
    useState<PaymentScreenCheckout | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const [webviewVisible, setWebviewVisible] = useState(false);

  const handledRef = useRef(false);
  const initStartedRef = useRef(false);

  /* ── Reset on open ─────────────────────────────────────────── */
  useEffect(() => {
    if (!visible) return;
    handledRef.current = false;
    initStartedRef.current = false;
    setLocalError(null);
    setWebviewVisible(false);
    dispatch(clearCheckout());
    dispatch(clearVerification());

    if (checkout) {
      setActiveCheckout(checkout);
      setPhase("ready");
      setWebviewVisible(true);
      return;
    }
    setActiveCheckout(null);
    if (orderId) {
      setPhase("initializing");
    } else {
      setPhase("error");
      setLocalError("No payment context provided.");
    }
  }, [visible, checkout, orderId, dispatch]);

  /* ── Initialize from orderId ──────────────────────────────── */
  useEffect(() => {
    if (!visible || checkout || !orderId) return;
    if (initStartedRef.current) return;
    initStartedRef.current = true;
    (async () => {
      try {
        await dispatch(initializePayment({ orderId, callbackUrl })).unwrap();
      } catch {
        /* surfaced by the initError effect below */
      }
    })();
  }, [visible, checkout, orderId, callbackUrl, dispatch]);

  /* ── Pick up initialized checkout from slice ──────────────── */
  useEffect(() => {
    if (!visible || checkout || !orderId) return;
    if (!sliceCheckout) return;
    setActiveCheckout(sliceCheckout);
    setPhase("ready");
    setWebviewVisible(true);
  }, [visible, checkout, orderId, sliceCheckout]);

  /* ── Surface initialize errors ────────────────────────────── */
  useEffect(() => {
    if (!visible || checkout || !orderId) return;
    if (!initError) return;
    setPhase("error");
    setLocalError(initError);
    onError?.(initError);
  }, [visible, checkout, orderId, initError, onError]);

  /* ── WebView callback ─────────────────────────────────────── */
  const handleReference = useCallback(
    async (reference: string) => {
      if (handledRef.current) return;
      handledRef.current = true;
      setWebviewVisible(false);
      setPhase("verifying");
      setLocalError(null);
      try {
        const verification = await dispatch(
          verifyPayment({ reference }),
        ).unwrap();
        await Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Success,
        );
        await onSuccess(verification, reference);
      } catch (e) {
        const message =
          (typeof e === "string" && e) ||
          verifyError ||
          "Could not verify the payment";
        setPhase("error");
        setLocalError(message);
        onError?.(message);
      }
    },
    [dispatch, onSuccess, onError, verifyError],
  );

  const cancel = () => {
    dispatch(clearCheckout());
    dispatch(clearVerification());
    onCancel();
  };

  if (!visible) return null;

  return (
    <Modal visible animationType="slide" onRequestClose={cancel}>
      <View style={{ flex: 1, backgroundColor: PALETTE.bg }}>
        {/* Header */}
        <View
          style={{
            paddingTop: insets.top + 8,
            paddingHorizontal: 20,
            paddingBottom: 12,
            backgroundColor: PALETTE.surface,
            borderBottomWidth: 1,
            borderBottomColor: PALETTE.border,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <Pressable onPress={cancel} hitSlop={12}>
            <Ionicons name="close" size={24} color={PALETTE.text} />
          </Pressable>
          <Text
            style={{ fontSize: 16, fontWeight: "800", color: PALETTE.text }}
          >
            {title}
          </Text>
          <View style={{ width: 24 }} />
        </View>

        {/* Body */}
        <View
          style={{
            flex: 1,
            padding: 20,
            paddingBottom: insets.bottom + 20,
            justifyContent: "space-between",
          }}
        >
          <View>
            {subtitle && (
              <Text
                style={{
                  fontSize: 14,
                  color: PALETTE.subtext,
                  lineHeight: 20,
                  marginBottom: 16,
                }}
              >
                {subtitle}
              </Text>
            )}

            {activeCheckout && (
              <View
                style={{
                  backgroundColor: PALETTE.surface,
                  borderRadius: 16,
                  padding: 16,
                  borderWidth: 1,
                  borderColor: PALETTE.border,
                }}
              >
                <SummaryRow
                  label="Amount"
                  value={fmtMoney(
                    activeCheckout.amountMinor,
                    activeCheckout.currency,
                  )}
                  bold
                />
                {rows.map((row) => (
                  <SummaryRow key={row.label} {...row} />
                ))}
                <SummaryRow
                  label="Reference"
                  value={activeCheckout.reference}
                  mono
                />
              </View>
            )}

            {(phase === "initializing" || verifying) && (
              <View
                style={{
                  marginTop: 16,
                  backgroundColor: "#eef2ff",
                  borderRadius: 14,
                  padding: 16,
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 12,
                }}
              >
                <ActivityIndicator color={PALETTE.primary} />
                <Text
                  style={{
                    color: PALETTE.primary,
                    fontWeight: "700",
                    fontSize: 13,
                  }}
                >
                  {verifying
                    ? "Verifying your payment…"
                    : "Preparing your checkout…"}
                </Text>
              </View>
            )}

            {(localError || initError) && phase !== "verifying" && (
              <View
                style={{
                  marginTop: 16,
                  backgroundColor: "#fef2f2",
                  borderRadius: 14,
                  padding: 16,
                  borderWidth: 1,
                  borderColor: "#fecaca",
                }}
              >
                <Text
                  style={{
                    color: PALETTE.danger,
                    fontWeight: "700",
                    fontSize: 13,
                  }}
                >
                  {localError || initError}
                </Text>
              </View>
            )}
          </View>

          {/* Actions */}
          <View style={{ gap: 10 }}>
            {activeCheckout && phase !== "verifying" && (
              <Pressable
                onPress={() => {
                  handledRef.current = false;
                  setWebviewVisible(true);
                  setPhase("ready");
                }}
                style={({ pressed }) => ({
                  backgroundColor: "#0ba4db",
                  paddingVertical: 16,
                  borderRadius: 14,
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 8,
                  opacity: pressed ? 0.9 : 1,
                })}
              >
                <Ionicons name="card" size={20} color="#fff" />
                <Text
                  style={{ color: "#fff", fontWeight: "800", fontSize: 15 }}
                >
                  {phase === "error" ? "Try again" : "Pay"}{" "}
                  {fmtMoney(
                    activeCheckout.amountMinor,
                    activeCheckout.currency,
                  )}
                </Text>
              </Pressable>
            )}

            <Pressable
              onPress={cancel}
              style={({ pressed }) => ({
                backgroundColor: PALETTE.surface,
                paddingVertical: 14,
                borderRadius: 14,
                alignItems: "center",
                borderWidth: 1.5,
                borderColor: "#e2e8f0",
                opacity: pressed ? 0.85 : 1,
              })}
            >
              <Text
                style={{ color: PALETTE.text, fontWeight: "700", fontSize: 14 }}
              >
                Cancel payment
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Paystack WebView */}
        <Modal
          visible={webviewVisible}
          animationType="slide"
          onRequestClose={() => setWebviewVisible(false)}
        >
          <View style={{ flex: 1, backgroundColor: "#fff" }}>
            <View
              style={{
                paddingTop: insets.top + 8,
                paddingHorizontal: 16,
                paddingBottom: 12,
                borderBottomWidth: 1,
                borderBottomColor: PALETTE.border,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <Text style={{ fontWeight: "800", fontSize: 16 }}>
                Secure checkout
              </Text>
              <Pressable
                onPress={() => setWebviewVisible(false)}
                hitSlop={12}
                style={{
                  padding: 6,
                  borderRadius: 20,
                  backgroundColor: "#f1f5f9",
                }}
              >
                <Ionicons name="close" size={20} color={PALETTE.text} />
              </Pressable>
            </View>

            {activeCheckout?.authorizationUrl ? (
              <WebViewWithLoader
                url={activeCheckout.authorizationUrl}
                onReference={handleReference}
              />
            ) : (
              <View
                style={{
                  flex: 1,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Text style={{ color: PALETTE.danger }}>
                  Missing checkout URL
                </Text>
              </View>
            )}
          </View>
        </Modal>
      </View>
    </Modal>
  );
}

/* ────────────────────────────────────────────────────────────────
 * Sub-components
 * ──────────────────────────────────────────────────────────────── */

function SummaryRow({ label, value, mono, bold, hint }: PaymentScreenRow) {
  return (
    <View
      style={{
        flexDirection: "row",
        justifyContent: "space-between",
        paddingVertical: 8,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: PALETTE.border,
      }}
    >
      <Text style={{ color: PALETTE.subtext, fontSize: 13 }}>{label}</Text>
      <View style={{ alignItems: "flex-end", maxWidth: "60%" }}>
        <Text
          numberOfLines={1}
          style={{
            color: PALETTE.text,
            fontSize: 13,
            fontWeight: bold ? "800" : "600",
            fontFamily: mono ? MONO : undefined,
          }}
        >
          {value}
        </Text>
        {hint && (
          <Text style={{ color: PALETTE.subtext, fontSize: 11, marginTop: 2 }}>
            {hint}
          </Text>
        )}
      </View>
    </View>
  );
}

function WebViewWithLoader({
  url,
  onReference,
}: {
  url: string;
  onReference: (reference: string) => void;
}) {
  const [loading, setLoading] = useState(true);
  const handledRef = useRef(false);

  const onNav = (state: WebViewNavigation) => {
    if (handledRef.current) return;
    const u = state.url || "";
    // Paystack redirects to `<callbackUrl>?reference=...&trxref=...`
    const m = u.match(/[?&](?:reference|trxref)=([^&]+)/);
    if (m) {
      handledRef.current = true;
      onReference(decodeURIComponent(m[1]));
    }
  };

  return (
    <View style={{ flex: 1 }}>
      {loading && (
        <View
          style={{
            ...StyleSheet.absoluteFill,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: "#fff",
            zIndex: 2,
          }}
        >
          <ActivityIndicator size="large" color={PALETTE.primary} />
          <Text style={{ marginTop: 12, color: PALETTE.subtext }}>
            Loading Paystack…
          </Text>
        </View>
      )}
      <WebView
        source={{ uri: url }}
        onLoadEnd={() => setLoading(false)}
        onNavigationStateChange={onNav}
        startInLoadingState={false}
        javaScriptEnabled
        domStorageEnabled
      />
    </View>
  );
}

export default PaymentComponent;
