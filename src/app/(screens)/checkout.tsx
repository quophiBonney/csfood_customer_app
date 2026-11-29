// app/(screens)/checkout.tsx
import { CartSummary } from "@/components/cart";
import {
  AddressCard,
  DeliveryTimeRow,
  OrderNotesInput,
  PaymentMethodRow,
  PlaceOrderBar,
  SectionCard,
  TipSelector,
  ToggleRow,
  type Address,
  type DeliveryOption,
  type PaymentMethod,
} from "@/components/checkout";
import AppText from "@/constants/apptext";
import { COLORS } from "@/constants/colors";
import { useRouter } from "expo-router";
import { useState } from "react";
import { ScrollView, StyleSheet, TouchableOpacity, View } from "react-native";

// Mock — replace with Redux
const ADDRESS: Address = {
  id: "home",
  label: "Home",
  line: "12 Ring Road, Accra",
  instructions: "Blue gate, ring bell twice",
};

const METHODS: PaymentMethod[] = [
  { id: "card", label: "Visa •••• 4242", icon: "card-outline" },
  { id: "wallet", label: "FreshMart Wallet", icon: "wallet-outline" },
  { id: "cash", label: "Cash on delivery", icon: "cash-outline" },
];

export default function CheckoutScreen() {
  const router = useRouter();

  const [delivery, setDelivery] = useState<DeliveryOption>("asap");
  const [paymentId, setPaymentId] = useState("card");
  const [cutlery, setCutlery] = useState(false);
  const [contactless, setContactless] = useState(true);
  const [note, setNote] = useState("");
  const [tip, setTip] = useState(0);
  const [placing, setPlacing] = useState(false);

  // Mock numbers — in production pull from cart
  const subtotal = 115;
  const deliveryFee = 8;
  const serviceFee = 2.5;
  const discount = 0;
  const total = subtotal + deliveryFee + serviceFee - discount + tip;

  const placeOrder = async () => {
    setPlacing(true);
    try {
      // await api.placeOrder({ address, delivery, paymentId, note, tip, ... })
      router.replace("/(tabs)/orders");
    } finally {
      setPlacing(false);
    }
  };

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <AppText
          size="title"
          className="mt-5"
          style={{ color: COLORS.text, marginBottom: 4 }}
        >
          Checkout
        </AppText>

        <SectionCard
          title="Deliver to"
          action={
            <TouchableOpacity onPress={() => {}} hitSlop={8}>
              <AppText size="label" style={{ color: COLORS.primary }}>
                Edit
              </AppText>
            </TouchableOpacity>
          }
        >
          <AddressCard address={ADDRESS} onChange={() => {}} />
        </SectionCard>

        <SectionCard title="Delivery time">
          <DeliveryTimeRow value={delivery} onChange={setDelivery} />
        </SectionCard>

        <SectionCard title="Payment method">
          <PaymentMethodRow
            methods={METHODS}
            selectedId={paymentId}
            onSelect={setPaymentId}
          />
        </SectionCard>

        <SectionCard title="Note for the courier">
          <OrderNotesInput value={note} onChange={setNote} />
        </SectionCard>

        <SectionCard title="Preferences">
          <ToggleRow
            icon="restaurant-outline"
            label="Include cutlery"
            value={cutlery}
            onValueChange={setCutlery}
          />
          <View style={styles.rowSep} />
          <ToggleRow
            icon="shield-checkmark-outline"
            label="Contactless delivery"
            description="Leave the order at the door"
            value={contactless}
            onValueChange={setContactless}
          />
        </SectionCard>

        <SectionCard title="Add a tip for the courier">
          <TipSelector value={tip} onChange={setTip} />
        </SectionCard>

        <CartSummary
          subtotal={subtotal}
          deliveryFee={deliveryFee}
          serviceFee={serviceFee}
          discount={discount}
        />
      </ScrollView>

      <PlaceOrderBar total={total} onPress={placeOrder} loading={placing} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#F9FAFB" },
  content: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 140,
    gap: 12,
  },
  rowSep: { height: 1, backgroundColor: "#F3F4F6", marginVertical: 4 },
});
