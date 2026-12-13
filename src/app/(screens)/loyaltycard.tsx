// Inside RegistrationFlow, step 2
import LoyaltyCardFace from "@/components/loyaltycard/LoyaltyCardFace";
import NoCardHero from "@/components/loyaltycard/NoCardHero";
import PointsSheet from "@/components/loyaltycard/PointSheet";
import RegistrationFlow from "@/components/loyaltycard/RegistrationFlow";
import TierPickerSheet from "@/components/loyaltycard/TierPickerSheet";
import {
  CARD_PADDING,
  CARD_WIDTH,
  daysUntil,
  fmtDate,
  PALETTE,
} from "@/components/loyaltycard/theme";
import {
  ActionRow,
  GradientCta,
  SectionLabel,
  Table,
  type TableRow,
} from "@/components/loyaltycard/ui";
import AppText from "@/constants/apptext";
import { useAppDispatch, useAppSelector } from "@/store";
import {
  fetchMyAccount,
  fetchMyCard,
  selectCardLoaded,
  selectIsCardExpired,
  selectLoyaltyAccount,
  selectLoyaltyCard,
  selectPointsBalance,
  type ApplicationKind,
  type LoyaltyTier,
} from "@/store/slices/loyaltySlice";
import { Ionicons } from "@expo/vector-icons";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type FlowState = {
  visible: boolean;
  kind: ApplicationKind;
  tier?: LoyaltyTier;
};

export default function LoyaltyCardScreen() {
  const insets = useSafeAreaInsets();
  const dispatch = useAppDispatch();

  const card = useAppSelector(selectLoyaltyCard);
  const cardLoaded = useAppSelector(selectCardLoaded);
  const isExpired = useAppSelector(selectIsCardExpired);
  const account = useAppSelector(selectLoyaltyAccount);
  const points = useAppSelector(selectPointsBalance);

  const [sheet, setSheet] = useState<"points" | "tier" | null>(null);
  const [flow, setFlow] = useState<FlowState>({ visible: false, kind: "new" });
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    dispatch(fetchMyCard());
    dispatch(fetchMyAccount());
  }, [dispatch]);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.allSettled([
      dispatch(fetchMyCard()),
      dispatch(fetchMyAccount()),
    ]);
    setRefreshing(false);
  }, [dispatch]);

  const startFlow = useCallback((kind: ApplicationKind, tier?: LoyaltyTier) => {
    setSheet(null);
    // Let the sheet finish closing first; iOS can't present two modals at once.
    setTimeout(() => setFlow({ visible: true, kind, tier }), 320);
  }, []);

  const closeFlow = useCallback(
    () => setFlow((f) => ({ ...f, visible: false })),
    [],
  );

  const tier: any = card?.tier;
  const primary = tier?.design?.primaryColor || PALETTE.primary;
  const secondary = tier?.design?.secondaryColor || "#1e1b4b";
  const currentTierId: string | null =
    tier?.tierId ?? tier?._id ?? tier?.id ?? null;
  const fullNumber: string | null = (card as any)?.cardNumber ?? null;

  const daysLeft = useMemo(
    () => (card?.expiresAt ? daysUntil(card.expiresAt) : null),
    [card?.expiresAt],
  );

  const detailRows: TableRow[] = card
    ? [
        {
          label: "Status",
          value: card.status,
          badgeColor:
            card.status === "active" ? PALETTE.success : PALETTE.danger,
        },
        {
          label: "Biometric",
          value: card.hasDevice ? "Linked" : "Not linked",
          badgeColor: card.hasDevice ? PALETTE.success : PALETTE.warning,
        },
        { label: "Discount", value: `${card.tier?.discountPercent ?? 0}% off` },
        {
          label: "Expires",
          value: fmtDate(card.expiresAt),
          hint:
            daysLeft === null
              ? undefined
              : daysLeft < 0
                ? `Expired ${Math.abs(daysLeft)}d ago`
                : daysLeft <= 30
                  ? `${daysLeft} days left`
                  : undefined,
          hintTone: daysLeft !== null && daysLeft < 0 ? "danger" : "warning",
        },
      ]
    : [];

  return (
    <View style={{ flex: 1, backgroundColor: PALETTE.bg }}>
      <ScrollView
        contentContainerStyle={{
          paddingTop: insets.top + 16,
          paddingBottom: insets.bottom + 40,
          gap: 20,
        }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={refresh} />
        }
      >
        <View className="px-6">
          <AppText size="header2">My Card</AppText>
          <AppText>Get loyalty card to discounts, points and benefits</AppText>
        </View>

        {/* Loading skeleton */}
        {!cardLoaded && (
          <View style={{ paddingHorizontal: CARD_PADDING, gap: 12 }}>
            <View
              style={[
                styles.skeleton,
                {
                  width: CARD_WIDTH,
                  height: CARD_WIDTH / 1.586,
                  borderRadius: 20,
                },
              ]}
            />
            <View style={[styles.skeleton, { height: 68, borderRadius: 18 }]} />
            <View style={[styles.skeleton, { height: 68, borderRadius: 18 }]} />
          </View>
        )}

        {/* No card */}
        {cardLoaded && !card && (
          <NoCardHero onGetCard={() => startFlow("new")} />
        )}

        {/* Has card */}
        {card && (
          <>
            <View style={{ paddingHorizontal: CARD_PADDING }}>
              <LoyaltyCardFace
                tier={card.tier}
                holder={card.cardholderName}
                number={card.cardNumberMasked}
                fullNumber={fullNumber}
                expiry={card.expiresAt}
                status={card.status}
              />
            </View>

            {isExpired && (
              <View style={styles.banner}>
                <Ionicons name="warning" size={20} color={PALETTE.danger} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.bannerTitle}>Card expired</Text>
                  <Text style={styles.bannerText}>
                    Renew now to keep your {card.tier?.displayName} benefits.
                  </Text>
                </View>
              </View>
            )}

            <View style={{ paddingHorizontal: CARD_PADDING, gap: 10 }}>
              <ActionRow
                icon="star"
                tint="#f59e0b"
                title="Loyalty points"
                subtitle="Balance, earnings and how to redeem"
                trailing={
                  account === null
                    ? undefined
                    : `${points.toLocaleString()} pts`
                }
                onPress={() => setSheet("points")}
              />
              {isExpired ? (
                <GradientCta
                  colors={["#dc2626", "#7f1d1d"]}
                  icon="refresh"
                  title="Renew your card"
                  subtitle="Keep your tier and discount"
                  onPress={() => setSheet("tier")}
                />
              ) : (
                <GradientCta
                  colors={[primary, secondary]}
                  icon="rocket"
                  title="Upgrade your tier"
                  subtitle="Unlock bigger discounts and perks"
                  onPress={() => setSheet("tier")}
                />
              )}
            </View>

            <View style={{ paddingHorizontal: CARD_PADDING }}>
              <SectionLabel>Card details</SectionLabel>
              <Table rows={detailRows} />
            </View>
          </>
        )}
      </ScrollView>

      <PointsSheet
        visible={sheet === "points"}
        onClose={() => setSheet(null)}
        points={points}
        loading={account === null}
        account={account}
        tierName={card?.tier?.displayName}
      />

      <TierPickerSheet
        visible={sheet === "tier"}
        kind={isExpired ? "renewal" : "upgrade"}
        currentTierId={currentTierId}
        onClose={() => setSheet(null)}
        onContinue={(t) => startFlow(isExpired ? "renewal" : "upgrade", t)}
      />

      <RegistrationFlow
        visible={flow.visible}
        kind={flow.kind}
        presetTier={flow.tier}
        onClose={closeFlow}
        onCompleted={() => {
          dispatch(fetchMyCard());
          dispatch(fetchMyAccount());
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  h1: {
    fontSize: 28,
    fontWeight: "900",
    color: PALETTE.text,
    letterSpacing: -0.6,
  },
  sub: { fontSize: 13, color: PALETTE.subtext, marginTop: 4 },
  skeleton: { backgroundColor: "#e2e8f0" },
  banner: {
    marginHorizontal: CARD_PADDING,
    backgroundColor: PALETTE.dangerSoft,
    borderRadius: 16,
    padding: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderWidth: 1,
    borderColor: "#fecaca",
  },
  bannerTitle: { fontSize: 13, fontWeight: "700", color: PALETTE.danger },
  bannerText: { fontSize: 12, color: "#7f1d1d", marginTop: 2 },
});
