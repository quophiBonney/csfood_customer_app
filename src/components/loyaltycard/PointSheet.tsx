import { Ionicons } from "@expo/vector-icons";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import Sheet from "./Sheet";
import { PALETTE } from "./theme";
import { SectionLabel, Table, type TableRow } from "./ui";

type Props = {
  visible: boolean;
  onClose: () => void;
  points: number;
  loading: boolean;
  account: any | null;
  tierName?: string;
};

const pick = (o: any, keys: string[]) => {
  for (const k of keys) if (typeof o?.[k] === "number") return o[k] as number;
  return undefined;
};

const pts = (n: number) => `${n.toLocaleString()} pts`;

export default function PointsSheet({
  visible,
  onClose,
  points,
  loading,
  account,
  tierName,
}: Props) {
  const earned = pick(account, [
    "lifetimeEarned",
    "totalEarned",
    "lifetimePoints",
    "earnedTotal",
  ]);
  const redeemed = pick(account, [
    "lifetimeRedeemed",
    "totalRedeemed",
    "redeemedTotal",
    "pointsRedeemed",
  ]);

  const rows: TableRow[] = [
    { label: "Available balance", value: pts(points), strong: true },
    ...(earned !== undefined
      ? [{ label: "Total earned", value: pts(earned) }]
      : []),
    ...(redeemed !== undefined
      ? [{ label: "Total redeemed", value: pts(redeemed) }]
      : []),
    ...(tierName ? [{ label: "Membership", value: tierName }] : []),
  ];

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title="Loyalty points"
      subtitle="Your balance and how it grows"
    >
      <View style={styles.balanceWrap}>
        <Text style={styles.caption}>AVAILABLE BALANCE</Text>
        {loading ? (
          <ActivityIndicator
            color={PALETTE.primary}
            style={{ marginTop: 10 }}
          />
        ) : (
          <Text style={styles.balance}>
            {points.toLocaleString()}
            <Text style={styles.unit}> pts</Text>
          </Text>
        )}
      </View>

      <Table rows={rows} />

      <View style={{ marginTop: 6 }}>
        <SectionLabel>How it works</SectionLabel>
        <Step
          icon="bag-check-outline"
          title="Earn"
          text="Points are added on every paid order."
        />
        <Step
          icon="wallet-outline"
          title="Redeem"
          text="Use your balance at checkout."
        />
      </View>
    </Sheet>
  );
}

function Step({
  icon,
  title,
  text,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  text: string;
}) {
  return (
    <View style={styles.step}>
      <View style={styles.stepIcon}>
        <Ionicons name={icon} size={18} color={PALETTE.primary} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.stepTitle}>{title}</Text>
        <Text style={styles.stepText}>{text}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  balanceWrap: { alignItems: "center", paddingVertical: 8 },
  caption: {
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1.4,
    color: PALETTE.subtext,
  },
  balance: {
    fontSize: 48,
    fontWeight: "900",
    letterSpacing: -1.5,
    color: PALETTE.text,
    fontVariant: ["tabular-nums"],
  },
  unit: { fontSize: 16, fontWeight: "700", color: PALETTE.primary },
  step: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 8,
  },
  stepIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: PALETTE.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  stepTitle: { fontSize: 14, fontWeight: "700", color: PALETTE.text },
  stepText: { fontSize: 12, color: PALETTE.subtext, marginTop: 1 },
});
