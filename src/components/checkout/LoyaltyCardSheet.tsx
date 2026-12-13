import AppText from "@/constants/apptext";
import { COLORS } from "@/constants/colors";
import { api } from "@/services/api";
import { Ionicons } from "@expo/vector-icons";
import * as LocalAuthentication from "expo-local-authentication";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Dimensions,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

export type VerifiedLoyaltyCard = {
  cardId: string;
  /** Full 16-digit number (digits only). Sent to the API as loyaltyCardNumber. */
  cardNumber: string;
  cardNumberMasked: string;
  cardholderName: string;
  tierName: string;
  discountPercent: number;
};

type Props = {
  visible: boolean;
  onClose: () => void;
  onVerified: (card: VerifiedLoyaltyCard) => void;
};

type Step = "number" | "biometric";

function errorMessage(err: any, fallback: string): string {
  const body = err?.response?.data;
  const e = body?.error ?? body;
  if (typeof e === "string") return e;
  return e?.message ?? err?.message ?? fallback;
}

const formatCardNumber = (digits: string) =>
  digits.replace(/(\d{4})(?=\d)/g, "$1 ");

export default function LoyaltyCardSheet({
  visible,
  onClose,
  onVerified,
}: Props) {
  const [step, setStep] = useState<Step>("number");
  const [digits, setDigits] = useState("");
  const [card, setCard] = useState<VerifiedLoyaltyCard | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fresh state every time the sheet opens.
  useEffect(() => {
    if (!visible) return;
    setStep("number");
    setDigits("");
    setCard(null);
    setBusy(false);
    setError(null);
  }, [visible]);

  const authenticate = useCallback(
    async (found: VerifiedLoyaltyCard) => {
      setError(null);
      setBusy(true);
      try {
        const hasHardware = await LocalAuthentication.hasHardwareAsync();
        const enrolled = await LocalAuthentication.isEnrolledAsync();

        if (!hasHardware || !enrolled) {
          setError(
            "Set up fingerprint or face unlock in your phone settings to use your loyalty card.",
          );
          return;
        }

        const result = await LocalAuthentication.authenticateAsync({
          promptMessage: "Verify it's you",
          cancelLabel: "Cancel",
          disableDeviceFallback: true,
        });

        if (!result.success) {
          setError(
            result.error === "user_cancel"
              ? "Verification cancelled. Tap below to try again."
              : "Verification failed. Tap below to try again.",
          );
          return;
        }

        onVerified(found);
      } catch {
        setError("Couldn't verify you. Please try again.");
      } finally {
        setBusy(false);
      }
    },
    [onVerified],
  );

  const submitNumber = useCallback(async () => {
    if (busy || digits.length !== 16) return;
    setError(null);
    setBusy(true);

    let found: VerifiedLoyaltyCard;
    try {
      const res = await api.post("/loyalty/cards/discount", {
        cardNumber: digits,
      });
      const d = res.data?.data ?? res.data;
      found = {
        cardId: String(d.cardId),
        cardNumber: digits,
        cardNumberMasked: d.cardNumberMasked ?? "",
        cardholderName: d.cardholderName ?? "",
        tierName: d.tierName ?? "Loyalty Member",
        discountPercent: Number(d.discountPercent) || 0,
      };
      setCard(found);
      setStep("biometric");
    } catch (err) {
      setError(errorMessage(err, "Couldn't check this card. Try again."));
      return;
    } finally {
      setBusy(false);
    }

    await authenticate(found);
  }, [authenticate, busy, digits]);

  const handleClose = () => {
    if (!busy) onClose();
  };

  const canContinue = digits.length === 16 && !busy;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={handleClose}
    >
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <Pressable style={styles.backdrop} onPress={handleClose}>
          <Pressable style={styles.sheet} onPress={() => {}}>
            <View style={styles.handle} />

            <View style={styles.sheetHeader}>
              <View style={styles.iconWrap}>
                <Ionicons
                  name={step === "number" ? "card-outline" : "finger-print"}
                  size={24}
                  color="#111827"
                />
              </View>

              <TouchableOpacity
                onPress={handleClose}
                style={styles.closeButton}
                activeOpacity={0.8}
                disabled={busy}
              >
                <Ionicons name="close" size={20} color="#111827" />
              </TouchableOpacity>
            </View>

            {step === "number" ? (
              <>
                <AppText variant="bold" style={styles.title}>
                  Enter your loyalty card number
                </AppText>
                <AppText style={styles.text}>
                  Type the 16-digit number on your card to get your member
                  discount.
                </AppText>

                <TextInput
                  value={formatCardNumber(digits)}
                  onChangeText={(t) => {
                    setError(null);
                    setDigits(t.replace(/\D/g, "").slice(0, 16));
                  }}
                  placeholder="0000 0000 0000 0000"
                  placeholderTextColor="#9CA3AF"
                  keyboardType="number-pad"
                  maxLength={19}
                  autoFocus
                  editable={!busy}
                  style={[styles.input, !!error && styles.inputError]}
                  accessibilityLabel="Loyalty card number"
                />

                {error ? (
                  <AppText style={styles.errorText}>{error}</AppText>
                ) : null}

                <TouchableOpacity
                  style={[
                    styles.primaryButton,
                    !canContinue && styles.primaryButtonDisabled,
                  ]}
                  onPress={submitNumber}
                  disabled={!canContinue}
                  activeOpacity={0.85}
                >
                  {busy ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <AppText variant="bold" style={styles.primaryButtonText}>
                      Continue
                    </AppText>
                  )}
                </TouchableOpacity>
              </>
            ) : (
              <>
                <AppText variant="bold" style={styles.title}>
                  Verify it's you
                </AppText>
                <AppText style={styles.text}>
                  Use your fingerprint or face to confirm this card.
                </AppText>

                {card ? (
                  <View style={styles.cardSummary}>
                    <View style={styles.cardSummaryText}>
                      <AppText variant="bold" style={styles.cardName}>
                        {card.cardholderName || "Cardholder"}
                      </AppText>
                      <AppText style={styles.cardMeta}>
                        {card.cardNumberMasked}
                      </AppText>
                      <AppText style={styles.cardMeta}>
                        {card.tierName} · {card.discountPercent}% off
                      </AppText>
                    </View>
                    <Ionicons
                      name="shield-checkmark-outline"
                      size={26}
                      color={COLORS.primary}
                    />
                  </View>
                ) : null}

                {error ? (
                  <AppText style={styles.errorText}>{error}</AppText>
                ) : null}

                <TouchableOpacity
                  style={[
                    styles.primaryButton,
                    busy && styles.primaryButtonDisabled,
                  ]}
                  onPress={() => card && authenticate(card)}
                  disabled={busy || !card}
                  activeOpacity={0.85}
                >
                  {busy ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <AppText variant="bold" style={styles.primaryButtonText}>
                      Verify now
                    </AppText>
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => {
                    setStep("number");
                    setCard(null);
                    setError(null);
                  }}
                  disabled={busy}
                  style={styles.linkButton}
                  activeOpacity={0.7}
                >
                  <AppText style={styles.linkText}>
                    Use a different card
                  </AppText>
                </TouchableOpacity>
              </>
            )}
          </Pressable>
        </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const { height } = Dimensions.get("window");

const styles = StyleSheet.create({
  flex: { flex: 1 },
  backdrop: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(0,0,0,0.35)",
  },
  sheet: {
    minHeight: height * 0.4,
    backgroundColor: "#fff",
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 22,
    shadowColor: "#000",
    shadowOpacity: 0.16,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: -4 },
    elevation: 20,
  },
  handle: {
    width: 54,
    height: 5,
    borderRadius: 999,
    backgroundColor: "#E5E7EB",
    alignSelf: "center",
    marginBottom: 16,
  },
  sheetHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  iconWrap: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: "#F3F4F6",
    alignItems: "center",
    justifyContent: "center",
  },
  closeButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#F3F4F6",
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 20,
    color: "#111827",
    marginBottom: 5,
    textAlign: "center",
  },
  text: {
    fontSize: 14,
    lineHeight: 20,
    color: "#6B7280",
    marginBottom: 16,
    textAlign: "center",
  },
  input: {
    height: 56,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    backgroundColor: "#F9FAFB",
    paddingHorizontal: 16,
    fontSize: 18,
    letterSpacing: 1.5,
    color: "#111827",
    textAlign: "center",
    marginBottom: 12,
  },
  inputError: { borderColor: "#FECACA", backgroundColor: "#FEF2F2" },
  errorText: {
    fontSize: 13,
    lineHeight: 18,
    color: "#DC2626",
    textAlign: "center",
    marginBottom: 12,
  },
  cardSummary: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: "#F9FAFB",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    padding: 16,
    marginBottom: 16,
  },
  cardSummaryText: { flex: 1 },
  cardName: { fontSize: 15, color: "#111827", marginBottom: 2 },
  cardMeta: { fontSize: 13, lineHeight: 18, color: "#6B7280" },
  primaryButton: {
    backgroundColor: COLORS.primary,
    paddingVertical: 15,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 40,
  },
  primaryButtonDisabled: { opacity: 0.5 },
  primaryButtonText: { color: "#fff", fontSize: 15 },
  linkButton: {
    alignItems: "center",
    paddingVertical: 8,
    marginBottom: 18,
  },
  linkText: { fontSize: 14, color: "#6B7280" },
});
