// app/(tabs)/cart.tsx
import {
  CartCheckoutBar,
  CartItemRow,
  CartSummary,
  EmptyCart,
  type CartItem,
} from "@/components/cart";
import DeliveryMap from "@/components/cart/DeliveryAddress";
import AppText from "@/constants/apptext";
import { COLORS } from "@/constants/colors";
import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";

const SEED: CartItem[] = [
  {
    id: "1",
    name: "Cheeseburger",
    image: {
      uri: "https://images.pexels.com/photos/1639557/pexels-photo-1639557.jpeg?auto=compress&cs=tinysrgb&w=300",
    },
    basePrice: 45.5,
    quantity: 2,
    options: [
      { label: "Extra cheese", price: 3 },
      { label: "Bacon strips", price: 5 },
    ],
    note: "No pickles",
  },
  {
    id: "2",
    name: "Fries",
    image: {
      uri: "https://images.pexels.com/photos/1583884/pexels-photo-1583884.jpeg?auto=compress&cs=tinysrgb&w=300",
    },
    basePrice: 12,
    quantity: 1,
  },
];

export default function CartScreen() {
  const router = useRouter();
  const [items, setItems] = useState<CartItem[]>(SEED);
  const [promo, setPromo] = useState<string | undefined>();

  const subtotal = useMemo(
    () =>
      items.reduce(
        (s, i) =>
          s +
          (i.basePrice + (i.options?.reduce((x, o) => x + o.price, 0) ?? 0)) *
            i.quantity,
        0,
      ),
    [items],
  );

  const deliveryFee = items.length ? 8 : 0;
  const serviceFee = items.length ? 2.5 : 0;
  const discount = promo ? subtotal * 0.1 : 0;
  const total = Math.max(0, subtotal + deliveryFee + serviceFee - discount);
  const itemCount = items.reduce((s, i) => s + i.quantity, 0);

  const updateQty = (id: string, q: number) =>
    setItems((prev) =>
      prev.map((i) => (i.id === id ? { ...i, quantity: q } : i)),
    );

  const remove = (id: string) =>
    setItems((prev) => prev.filter((i) => i.id !== id));

  if (!items.length) {
    return (
      <View style={styles.screen}>
        <EmptyCart onStartShopping={() => router.push("/(tabs)")} />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <AppText size="header" className="mt-5">
          Your cart
        </AppText>

        <View style={styles.card}>
          {items.map((item, idx) => (
            <View key={item.id}>
              <CartItemRow
                item={item}
                onQuantityChange={(q) => updateQty(item.id, q)}
                onRemove={() => remove(item.id)}
                onPress={() =>
                  router.push({
                    pathname: "/(screens)/details",
                    params: { id: item.id },
                  })
                }
              />
              {idx < items.length - 1 && <View style={styles.separator} />}
            </View>
          ))}
        </View>

        {/* <CartPromoCode
          onApply={async (c) => setPromo(c)}
          appliedCode={promo}
          onRemove={() => setPromo(undefined)}
        /> */}
        <DeliveryMap />
        <CartSummary
          subtotal={subtotal}
          deliveryFee={deliveryFee}
          serviceFee={serviceFee}
          discount={discount}
        />
      </ScrollView>

      <CartCheckoutBar
        total={total}
        itemCount={itemCount}
        onPress={() => router.push("/(screens)/checkout")}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#F9FAFB" },
  content: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 140,
    gap: 16,
  },
  pageTitle: { color: COLORS.text, marginBottom: 4 },
  card: {
    backgroundColor: "#fff",
    borderRadius: 10,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: "#F3F4F6",
  },
  separator: { height: 1, backgroundColor: "#F3F4F6" },
});
