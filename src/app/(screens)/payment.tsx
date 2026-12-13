import PaymentComponent from "@/components/payment/PaymentComponent";
import AppText from "@/constants/apptext";
import { COLORS } from "@/constants/colors";
import { useAppDispatch } from "@/store";
import { clearCart } from "@/store/slices/cartSlice";
import { useLocalSearchParams, useRouter } from "expo-router";
import { StyleSheet, TouchableOpacity, View } from "react-native";

export default function PaymentRoute() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { orderId, method } = useLocalSearchParams<{
    orderId?: string;
    method?: string;
  }>();

  if (!orderId) {
    return (
      <View style={styles.center}>
        <AppText size="label" style={{ color: COLORS.textMuted }}>
          We couldn't find an order to pay for.
        </AppText>
        <TouchableOpacity style={styles.back} onPress={() => router.back()}>
          <AppText size="label" style={{ color: COLORS.text }}>
            Go back
          </AppText>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: "#fff" }}>
      <PaymentComponent
        visible
        orderId={String(orderId)}
        title="Pay for your order"
        subtitle="Complete your payment to confirm the order."
        rows={
          method
            ? [
                {
                  label: "Method",
                  value: method === "card" ? "Loyalty card" : "Mobile Money",
                },
              ]
            : []
        }
        onSuccess={async () => {
          dispatch(clearCart());
          router.replace("/(tabs)/orders"); // change to your order-confirmation route
        }}
        onCancel={() => router.back()}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12 },
  back: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: "#E6E8F0",
  },
});
