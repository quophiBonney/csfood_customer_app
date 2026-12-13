import PaymentComponent from "@/components/payment/PaymentComponent";
import { COLORS } from "@/constants/colors";
import { useActiveTiers } from "@/hooks/useActiveTiers";
import { useBiometricEnroll } from "@/hooks/useBiometricEnroll";
import { attachDeviceToCard, resolveIssuedCardId } from "@/services/loyaltyApi";
import { useAppDispatch, useAppSelector } from "@/store";
import {
  clearCheckout,
  fetchMyAccount,
  fetchMyCard,
  selectSubmitError,
  selectSubmitting,
  startApplication,
  type ApplicationCheckout,
  type ApplicationKind,
  type LoyaltyTier,
} from "@/store/slices/loyaltySlice";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Linking,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import BiometricStep from "./BiometricStep";
import LoyaltyCardFace from "./LoyaltyCardFace";
import { errText, fmtMoney, PALETTE } from "./theme";
import TierOption from "./TierOption";
import { Button, Table } from "./ui";

type Step = 0 | 1 | 2 | 3;

type Props = {
  visible: boolean;
  kind: ApplicationKind;
  /** Upgrade / renewal arrive with the tier already chosen. */
  presetTier?: LoyaltyTier;
  onClose: () => void;
  onCompleted: () => void;
};

const TITLES: Record<ApplicationKind, string> = {
  new: "Get your card",
  upgrade: "Upgrade your card",
  renewal: "Renew your card",
};

export default function RegistrationFlow({
  visible,
  kind,
  presetTier,
  onClose,
  onCompleted,
}: Props) {
  const insets = useSafeAreaInsets();
  const dispatch = useAppDispatch();
  const submitting = useAppSelector(selectSubmitting);
  const submitError = useAppSelector(selectSubmitError);

  const { tiers, loading: tiersLoading } = useActiveTiers(
    visible && !presetTier,
  );
  const bio = useBiometricEnroll(visible);

  const [step, setStep] = useState<Step>(0);
  const [selectedTier, setSelectedTier] = useState<LoyaltyTier | null>(null);
  const [application, setApplication] = useState<ApplicationCheckout | null>(
    null,
  );
  const [payVisible, setPayVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [flowError, setFlowError] = useState<string | null>(null);
  const [pendingCardId, setPendingCardId] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) return;
    setSelectedTier(presetTier ?? null);
    setStep(presetTier ? 1 : 0);
    setApplication(null);
    setPayVisible(false);
    setFlowError(null);
    setPendingCardId(null);
  }, [visible, presetTier]);

  const closeAll = useCallback(() => {
    dispatch(clearCheckout());
    onClose();
  }, [dispatch, onClose]);

  const checkout = useMemo(
    () =>
      application?.authorizationUrl
        ? {
            reference: application.reference,
            authorizationUrl: application.authorizationUrl, // free tier never reaches here
            amountMinor: application.amountMinor,
            currency: application.currency,
          }
        : null,
    [application],
  );
  const finishSetup = useCallback(
    async (cardId: string) => {
      if (!bio.deviceKey) return;
      setBusy(true);
      setFlowError(null);
      try {
        await attachDeviceToCard(cardId, bio.deviceKey.publicKeyPem);
        setPendingCardId(null);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        dispatch(fetchMyCard());
        dispatch(fetchMyAccount());
        dispatch(clearCheckout());
        setStep(3);
      } catch (e) {
        // The card is already paid/issued; let the user retry just this part.
        setPendingCardId(cardId);
        setStep(2);
        setFlowError(errText(e, "Could not link this device to your card"));
      } finally {
        setBusy(false);
      }
    },
    [bio.deviceKey, dispatch],
  );

  const begin = async () => {
    if (!selectedTier || !bio.deviceKey) return;
    setFlowError(null);
    try {
      const result = await dispatch(
        startApplication({ kind, tierId: selectedTier._id }),
      ).unwrap();
      setApplication(result);

      // Free tier: the card is already issued.
      if (result.status === "paid" || Number(result.amountMinor ?? 0) === 0) {
        setBusy(true);
        try {
          await finishSetup(await resolveIssuedCardId(result));
        } catch (e) {
          setFlowError(errText(e, "Could not finish card setup"));
          setBusy(false);
        }
        return;
      }

      setStep(2);
      setPayVisible(true);
    } catch (e) {
      setFlowError(errText(e, "Could not start your application"));
    }
  };

  const fee = Number(selectedTier?.registrationFeeMinor ?? 0);
  const canGoBack = !presetTier;

  /* Footer per step */
  const footer =
    step === 0 ? (
      <Button
        label={
          selectedTier
            ? `Continue with ${selectedTier.displayName}`
            : "Select a tier"
        }
        icon={selectedTier ? "arrow-forward" : undefined}
        disabled={!selectedTier}
        onPress={() => setStep(1)}
      />
    ) : step === 1 ? (
      <View style={{ gap: 8 }}>
        {bio.available === false && !bio.deviceKey ? (
          <Button
            label="Open settings"
            variant="ghost"
            icon="settings-outline"
            onPress={() => Linking.openSettings()}
          />
        ) : null}
        <View style={styles.footerRow}>
          <Button
            label={canGoBack ? "Back" : "Cancel"}
            variant="secondary"
            disabled={bio.busy || submitting}
            onPress={canGoBack ? () => setStep(0) : closeAll}
            style={{ flex: 1 }}
          />
          {!bio.deviceKey ? (
            <Button
              label={
                bio.available === false ? "Try again" : "Enroll biometrics"
              }
              icon="finger-print"
              loading={bio.busy}
              onPress={bio.enroll}
              style={{ flex: 2 }}
            />
          ) : (
            <Button
              label={fee > 0 ? "Continue to payment" : "Activate card"}
              icon="arrow-forward"
              loading={submitting}
              onPress={begin}
              style={{ flex: 2 }}
            />
          )}
        </View>
      </View>
    ) : step === 2 && application && !pendingCardId ? (
      <View style={{ gap: 4 }}>
        <Button
          label={`Pay ${fmtMoney(application.amountMinor, application.currency)}`}
          icon="lock-closed"
          onPress={() => setPayVisible(true)}
        />
        <Button label="Pay later" variant="ghost" onPress={closeAll} />
      </View>
    ) : step === 2 && pendingCardId ? (
      <Button
        label="Finish setup"
        icon="refresh"
        loading={busy}
        onPress={() => finishSetup(pendingCardId)}
      />
    ) : null;

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={closeAll}>
      <View style={styles.root}>
        {step < 3 ? (
          <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
            <View style={styles.headerRow}>
              <Pressable
                onPress={closeAll}
                hitSlop={12}
                style={styles.close}
                accessibilityLabel="Close"
              >
                <Ionicons name="close" size={20} color={PALETTE.text} />
              </Pressable>
              <Text style={styles.headerTitle}>{TITLES[kind]}</Text>
              <Text style={styles.headerStep}>{step + 1}/3</Text>
            </View>
            <Stepper step={step} />
          </View>
        ) : null}

        <ScrollView
          contentContainerStyle={[
            styles.content,
            step === 3 && {
              paddingTop: insets.top + 40,
              flexGrow: 1,
              justifyContent: "center",
            },
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {step === 0 && (
            <>
              <Text style={styles.title}>Pick your tier</Text>
              <Text style={styles.subtitle}>
                Higher tiers unlock bigger discounts.
              </Text>
              {tiersLoading && tiers.length === 0 ? (
                <ActivityIndicator
                  color={PALETTE.primary}
                  style={{ paddingVertical: 40 }}
                />
              ) : (
                tiers.map((t) => (
                  <TierOption
                    key={t._id}
                    tier={t}
                    selected={selectedTier?._id === t._id}
                    onPress={() => setSelectedTier(t)}
                  />
                ))
              )}
            </>
          )}

          {step === 1 && (
            <>
              <Text style={styles.title}>Secure your card</Text>
              <Text style={styles.subtitle}>
                Bind it to this device with your biometric before paying.
              </Text>
              <BiometricStep
                available={bio.available}
                busy={bio.busy}
                enrolled={!!bio.deviceKey}
                error={bio.error}
              />
              {submitError ? (
                <Text style={styles.error}>{submitError}</Text>
              ) : null}
              {flowError ? <Text style={styles.error}>{flowError}</Text> : null}
            </>
          )}

          {step === 2 && application && (
            <>
              {pendingCardId ? (
                <View style={styles.notice}>
                  <Ionicons
                    name="checkmark-circle"
                    size={22}
                    color={PALETTE.success}
                  />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.noticeTitle}>Payment received</Text>
                    <Text style={styles.noticeText}>
                      One last step: link this device to your card.
                    </Text>
                  </View>
                </View>
              ) : (
                <>
                  <Text style={styles.title}>Review & pay</Text>
                  <Text style={styles.subtitle}>
                    Secure checkout opens in a moment.
                  </Text>
                  <Table
                    rows={[
                      {
                        label: "Tier",
                        value: selectedTier?.displayName ?? "—",
                      },
                      {
                        label: "Discount",
                        value: `${selectedTier?.discountPercent ?? 0}% off every order`,
                      },
                      {
                        label: "Valid for",
                        value: selectedTier?.validityMonths
                          ? `${selectedTier.validityMonths} months`
                          : "Lifetime",
                      },
                      {
                        label: "Amount",
                        value: fmtMoney(
                          application.amountMinor,
                          application.currency,
                        ),
                        strong: true,
                      },
                    ]}
                  />
                </>
              )}
              {flowError ? <Text style={styles.error}>{flowError}</Text> : null}
            </>
          )}

          {step === 3 && (
            <Success
              tier={selectedTier}
              onDone={() => {
                onCompleted();
                closeAll();
              }}
              bottomInset={insets.bottom}
            />
          )}
        </ScrollView>

        {footer ? (
          <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
            {footer}
          </View>
        ) : null}

        {busy ? (
          <View style={styles.overlay}>
            <ActivityIndicator size="large" color={PALETTE.primary} />
            <Text style={styles.overlayText}>Finishing your card…</Text>
          </View>
        ) : null}

        {checkout ? (
          <PaymentComponent
            visible={payVisible}
            checkout={checkout}
            title="Complete your card registration"
            subtitle="Pay to activate your loyalty card."
            rows={[
              { label: "Tier", value: selectedTier?.displayName ?? "" },
              {
                label: "Discount",
                value: `${selectedTier?.discountPercent ?? 0}% off`,
              },
            ]}
            onSuccess={async (verification: any) => {
              setPayVisible(false);
              if (
                verification.kind === "loyalty_application" &&
                verification.cardSnapshot
              ) {
                // Backend already activated the card in `finalizeLoyalty`;
                // we only attach the biometric to the issued card.
                await finishSetup(verification.cardSnapshot._id);
              } else {
                setFlowError(
                  "Payment verified, but your card was not returned. Pull to refresh on the card screen.",
                );
              }
            }}
            onCancel={() => setPayVisible(false)}
          />
        ) : null}
      </View>
    </Modal>
  );
}

/* ── Stepper ─────────────────────────────────────────────── */

const LABELS = ["Tier", "Secure", "Pay"];

function Stepper({ step }: { step: Step }) {
  return (
    <View style={styles.stepper}>
      {LABELS.map((label, i) => {
        const done = step > i;
        const active = step === i;
        return (
          <View key={label} style={{ flex: 1, gap: 6 }}>
            <View
              style={[
                styles.bar,
                (done || active) && { backgroundColor: COLORS.primary },
                active && { opacity: 0.55 },
              ]}
            />
            <Text
              style={[
                styles.stepLabel,
                (done || active) && { color: PALETTE.primary },
              ]}
            >
              {label}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

/* ── Success ─────────────────────────────────────────────── */

function Success({
  tier,
  onDone,
  bottomInset,
}: {
  tier: LoyaltyTier | null;
  onDone: () => void;
  bottomInset: number;
}) {
  const pop = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.spring(pop, {
      toValue: 1,
      bounciness: 14,
      speed: 10,
      useNativeDriver: true,
    }).start();
  }, [pop]);

  return (
    <View style={{ alignItems: "center", gap: 18, paddingBottom: bottomInset }}>
      <Animated.View
        style={[
          styles.successIcon,
          { transform: [{ scale: pop }], opacity: pop },
        ]}
      >
        <Ionicons name="checkmark" size={46} color="#fff" />
      </Animated.View>
      <Text style={[styles.title, { textAlign: "center" }]}>
        You're all set!
      </Text>
      <Text style={[styles.subtitle, { textAlign: "center", marginTop: 0 }]}>
        Your {tier?.displayName} card is active. Show it at checkout to start
        saving.
      </Text>
      <LoyaltyCardFace tier={tier} width={260} holder="Welcome" />
      <Button
        label="View my card"
        onPress={onDone}
        style={{ alignSelf: "stretch", marginTop: 8 }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: PALETTE.bg },
  header: {
    backgroundColor: PALETTE.surface,
    paddingHorizontal: 20,
    paddingBottom: 14,
    gap: 14,
    borderBottomWidth: 1,
    borderBottomColor: PALETTE.border,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  close: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "#f1f5f9",
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: { fontSize: 16, fontWeight: "800", color: PALETTE.text },
  headerStep: {
    width: 34,
    textAlign: "right",
    fontSize: 12,
    fontWeight: "700",
    color: PALETTE.subtext,
  },

  stepper: { flexDirection: "row", gap: 8 },
  bar: { height: 4, borderRadius: 2, backgroundColor: "#e2e8f0" },
  stepLabel: { fontSize: 11, fontWeight: "700", color: "#94a3b8" },

  content: { padding: 20, paddingBottom: 32, gap: 14 },
  title: {
    fontSize: 24,
    fontWeight: "900",
    color: PALETTE.text,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 13,
    color: PALETTE.subtext,
    lineHeight: 19,
    marginTop: -8,
  },
  error: { fontSize: 12, color: PALETTE.danger, textAlign: "center" },

  footer: {
    paddingHorizontal: 20,
    paddingTop: 12,
    backgroundColor: PALETTE.surface,
    borderTopWidth: 1,
    borderTopColor: PALETTE.border,
  },
  footerRow: { flexDirection: "row", gap: 12 },

  notice: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 16,
    borderRadius: 18,
    backgroundColor: PALETTE.successSoft,
    borderWidth: 1,
    borderColor: "#bbf7d0",
  },
  noticeTitle: { fontSize: 15, fontWeight: "800", color: PALETTE.text },
  noticeText: { fontSize: 12, color: PALETTE.subtext, marginTop: 2 },

  overlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(255,255,255,0.92)",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    zIndex: 10,
  },
  overlayText: { fontSize: 14, fontWeight: "700", color: PALETTE.primary },

  successIcon: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: PALETTE.success,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: PALETTE.success,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 8,
  },
});
