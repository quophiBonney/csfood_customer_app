import AppText from "@/constants/apptext";
import { COLORS } from "@/constants/colors";
import { formatPrice } from "@/store/slices/menuSlice";
import { StyleSheet, View } from "react-native";

type Props = {
  subtotalMinor: number;
  deliveryFeeMinor?: number;
  serviceFeeMinor?: number;
  discountMinor?: number;
  totalMinor: number;
};

export default function CartSummary({
  subtotalMinor,
  deliveryFeeMinor,
  serviceFeeMinor,
  discountMinor,
  totalMinor,
}: Props) {
  const rows: { label: string; value: number }[] = [
    { label: "Subtotal", value: subtotalMinor },
  ];
  if (deliveryFeeMinor !== undefined)
    rows.push({ label: "Delivery fee", value: deliveryFeeMinor });
  if (serviceFeeMinor !== undefined)
    rows.push({ label: "Service fee", value: serviceFeeMinor });
  if (discountMinor && discountMinor > 0)
    rows.push({ label: "Promo discount", value: -discountMinor });

  return (
    <View style={styles.card}>
      {rows.map((r) => (
        <View key={r.label} style={styles.row}>
          <AppText size="body" style={styles.label}>
            {r.label}
          </AppText>
          <AppText
            size="body"
            style={[styles.value, r.value < 0 && { color: "#16A34A" }]}
          >
            {r.value < 0 ? "- " : ""}
            {formatPrice(Math.abs(r.value))}
          </AppText>
        </View>
      ))}

      <View style={styles.divider} />

      <View style={styles.row}>
        <AppText size="title" style={{ color: COLORS.text }}>
          Total
        </AppText>
        <AppText size="title" style={{ color: COLORS.text }}>
          {formatPrice(totalMinor)}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#fff",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#F3F4F6",
    padding: 16,
    marginTop: 20,
    gap: 10,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  label: { color: COLORS.textMuted },
  value: { color: COLORS.text },
  divider: { height: 1, backgroundColor: "#F3F4F6", marginVertical: 6 },
});
