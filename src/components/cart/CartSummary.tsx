import AppText from "@/constants/apptext";
import { COLORS } from "@/constants/colors";
import { StyleSheet, View } from "react-native";

type Row = { label: string; value: number; emphasis?: boolean };

type Props = {
  subtotal: number;
  deliveryFee?: number;
  serviceFee?: number;
  discount?: number;
};

export default function CartSummary({
  subtotal,
  deliveryFee = 0,
  serviceFee = 0,
  discount = 0,
}: Props) {
  const total = Math.max(0, subtotal + deliveryFee + serviceFee - discount);

  const rows: Row[] = [
    { label: "Subtotal", value: subtotal },
    { label: "Delivery fee", value: deliveryFee },
    { label: "Service fee", value: serviceFee },
    ...(discount > 0 ? [{ label: "Promo discount", value: -discount }] : []),
  ];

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
            {r.value < 0 ? "- " : ""}GHS {Math.abs(r.value).toFixed(2)}
          </AppText>
        </View>
      ))}

      <View style={styles.divider} />

      <View style={styles.row}>
        <AppText size="title" style={{ color: COLORS.text }}>
          Total
        </AppText>
        <AppText size="title" style={{ color: COLORS.text }}>
          GHS {total.toFixed(2)}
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
  divider: {
    height: 1,
    backgroundColor: "#F3F4F6",
    marginVertical: 6,
  },
});
