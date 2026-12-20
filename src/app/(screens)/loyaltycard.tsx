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
import { type TableRow } from "@/components/loyaltycard/ui";
import AppText from "@/constants/apptext";
import { COLORS } from "@/constants/colors";
import { useActiveTiers } from "@/hooks/useActiveTiers";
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
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Pressable,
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

const iconForTier = (tier: LoyaltyTier): keyof typeof Ionicons.glyphMap => {
  const discount = Number(tier.discountPercent ?? 0);
  if (discount >= 20) return "diamond-outline";
  if (discount >= 10) return "rocket-outline";
  if (discount > 0) return "pricetag-outline";
  return "star-outline";
};

export default function LoyaltyCardScreen() {
  const insets = useSafeAreaInsets();
  const dispatch = useAppDispatch();

  const card = useAppSelector(selectLoyaltyCard);
  const cardLoaded = useAppSelector(selectCardLoaded);
  const isExpired = useAppSelector(selectIsCardExpired);
  const account = useAppSelector(selectLoyaltyAccount);
  const points = useAppSelector(selectPointsBalance);

  console.log("[LC] render", {
    cardLoaded,
    hasCard: !!card,
    cardNumber: (card as any)?.cardNumber,
    cardNumberMasked: (card as any)?.cardNumberMasked,
  });

  const { tiers, loading: tiersLoading } = useActiveTiers(true);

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
  const primary = tier?.design?.primaryColor || COLORS.primary;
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

  const holderName = card?.cardholderName || "there";

  const onTierPress = useCallback(
    (t: LoyaltyTier) => {
      if (!card) {
        startFlow("new", t);
        return;
      }
      setSheet("tier");
    },
    [card, startFlow],
  );

  return (
    <View style={{ flex: 1, backgroundColor: PALETTE.bg }}>
      <ScrollView
        contentContainerStyle={{
          paddingBottom: insets.bottom + 40,
        }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={refresh}
            tintColor={COLORS.primary}
            colors={[COLORS.primary]}
          />
        }
      >
        {/* Header */}
        <LinearGradient
          colors={[COLORS.primary, COLORS.faded]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.header, { paddingTop: insets.top + 16 }]}
        >
          <View className="flex flex-row items-center gap-2">
            <View>
              <Ionicons
                name="chevron-back"
                size={25}
                color="white"
                onPress={() => router.push("/(tabs)/account")}
              />
            </View>
            <View>
              <AppText size="header" style={{ color: "white" }}>
                Hello {holderName}
              </AppText>
            </View>
          </View>
        </LinearGradient>

        {/* Floating points card */}
        <View style={styles.floatingWrap}>
          <Pressable
            onPress={() => setSheet("points")}
            style={({ pressed }) => [
              styles.pointsCard,
              { opacity: pressed ? 0.9 : 1 },
            ]}
          >
            <View className="flex flex-row justify-between">
              <View
                style={{
                  flex: 1,
                  flexDirection: "row",
                  justifyContent: "space-between",
                }}
              >
                <View
                  className="flex flex-row gap-2"
                  style={styles.pointsLabel}
                >
                  <Ionicons name="diamond" size={20} color={COLORS.primary} />
                  <AppText size="body2" style={styles.displayTierName}>
                    {card?.tier?.displayName ?? "Points"}
                  </AppText>
                </View>
                <AppText size="header">
                  {points.toLocaleString()}
                  <AppText size="caption2" style={styles.pointsTag}>
                    {" "}
                    pts
                  </AppText>
                </AppText>
              </View>
            </View>
          </Pressable>

          {/* Tier row: icon + tier name */}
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

        {/* Card exists */}
        {card && (
          <>
            {/* {card && (
              <View>
                <SectionLabel>Card details</SectionLabel>
                <Table rows={detailRows} />
              </View>
            )} */}
            <View className="px-3 mt-5">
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
          </>
        )}

        {/* Get more points */}
        <View style={styles.section}>
          <View style={styles.sectionHead}>
            <AppText style={styles.sectionTitle}>Get more points</AppText>
            <Ionicons name="chevron-forward" size={18} color={COLORS.primary} />
          </View>

          <View style={styles.actionRow}>
            <PointActionCard
              icon="bag-handle-outline"
              title="Order now and earn points"
              text="Points are added on every paid order."
              cta="Go"
              onPress={() => (card ? setSheet("points") : startFlow("new"))}
            />
            <PointActionCard
              icon="person-outline"
              title="Upgrade your tier"
              text="Unlock bigger discounts and perks."
              cta="Go"
              onPress={() => setSheet("tier")}
            />
          </View>
        </View>

        {/* Card details */}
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

function PointActionCard({
  icon,
  title,
  text,
  cta,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  text: string;
  cta: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.actionCard,
        { opacity: pressed ? 0.88 : 1 },
      ]}
    >
      <View style={styles.actionIcon}>
        <Ionicons name={icon} size={20} color={COLORS.primary} />
      </View>
      <AppText style={styles.actionTitle}>{title}</AppText>
      <AppText style={styles.actionText}>{text}</AppText>
      <View style={styles.actionBtn}>
        <AppText style={styles.actionBtnText}>{cta}</AppText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 20,
    paddingBottom: 86,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  floatingWrap: {
    marginTop: -58,
    backgroundColor: "#fff",
    elevation: 10,
    borderRadius: 10,
    marginHorizontal: 10,
    zIndex: 1,
    padding: 25,
  },
  pointsCard: {
    backgroundColor: COLORS.white,
    borderRadius: 22,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.16,
    shadowRadius: 18,
    elevation: 8,
  },
  pointsIcon: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: COLORS.faded,
    alignItems: "center",
    justifyContent: "center",
  },
  pointsLabel: {
    backgroundColor: COLORS.faded,
    padding: 8,
    borderRadius: 10,
    alignItems: "center",
  },
  displayTierName: {
    color: COLORS.primary,
  },
  pointsValue: {
    fontSize: 28,
    fontWeight: "900",
    color: PALETTE.text,
    letterSpacing: -0.8,
    marginTop: 1,
  },
  pointsTag: {
    color: COLORS.primary,
  },

  tierRow: {
    gap: 18,
    paddingVertical: 4,
  },
  tierItem: {
    width: 76,
    alignItems: "center",
    gap: 8,
  },
  tierIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: COLORS.faded,
    alignItems: "center",
    justifyContent: "center",
  },
  tierName: {
    fontSize: 11,
    fontWeight: "700",
    color: PALETTE.text,
    textAlign: "center",
  },

  section: {
    paddingHorizontal: 20,
    marginTop: 22,
  },
  sectionHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "900",
    color: PALETTE.text,
    letterSpacing: -0.2,
  },
  actionRow: {
    flexDirection: "row",
    gap: 12,
  },
  actionCard: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: PALETTE.border,
    padding: 14,
    gap: 8,
  },
  actionIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: COLORS.faded,
    alignItems: "center",
    justifyContent: "center",
  },
  actionTitle: {
    fontSize: 13,
    fontWeight: "800",
    color: PALETTE.text,
    lineHeight: 17,
  },
  actionText: {
    fontSize: 11,
    color: PALETTE.subtext,
    lineHeight: 15,
  },
  actionBtn: {
    marginTop: 2,
    backgroundColor: COLORS.faded,
    borderRadius: 10,
    paddingVertical: 8,
    alignItems: "center",
  },
  actionBtnText: {
    fontSize: 12,
    fontWeight: "800",
    color: COLORS.primary,
  },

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
    marginTop: 12,
  },
  bannerTitle: { fontSize: 13, fontWeight: "700", color: PALETTE.danger },
  bannerText: { fontSize: 12, color: "#7f1d1d", marginTop: 2 },
});
