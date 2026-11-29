import {
  ActiveOrderCard,
  OrderHistoryRow,
  OrdersEmptyState,
  OrdersTabs,
  type Order,
  type OrdersTab,
} from "@/components/orders";
import AppText from "@/constants/apptext";
import { COLORS } from "@/constants/colors";
import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

// Mock data — replace with `useSelector((s: RootState) => s.orders.list)`.
const ACTIVE_ORDERS: Order[] = [
  {
    id: "o1",
    restaurant: {
      name: "Burger Haven",
      image: {
        uri: "https://images.pexels.com/photos/1639557/pexels-photo-1639557.jpeg?auto=compress&cs=tinysrgb&w=200",
      },
    },
    items: [
      { name: "Cheeseburger", quantity: 2, price: 25 },
      { name: "Fries", quantity: 1, price: 20 },
    ],
    total: 78.5,
    status: "on_the_way",
    placedAt: new Date().toISOString(),
    etaMinutes: 18,
    courier: { name: "Kwame A.", rating: 4.9 },
  },
];

const PAST_ORDERS: Order[] = [
  {
    id: "o2",
    restaurant: {
      name: "Wrap Station",
      image: {
        uri: "https://images.pexels.com/photos/461198/pexels-photo-461198.jpeg?auto=compress&cs=tinysrgb&w=200",
      },
    },
    items: [{ name: "Chicken Wrap", quantity: 1, price: 20 }],
    total: 45.5,
    status: "delivered",
    placedAt: "2025-11-12T14:30:00.000Z",
    rating: 5,
  },
  {
    id: "o3",
    restaurant: {
      name: "Green Bowl",
      image: {
        uri: "https://images.pexels.com/photos/1435904/pexels-photo-1435904.jpeg?auto=compress&cs=tinysrgb&w=200",
      },
    },
    items: [
      { name: "Caesar Salad", quantity: 1, price: 30 },
      { name: "Lemonade", quantity: 2, price: 40 },
    ],
    total: 32.0,
    status: "delivered",
    placedAt: "2025-11-08T11:15:00.000Z",
  },
  {
    id: "o4",
    restaurant: {
      name: "Pizza Roma",
      image: {
        uri: "https://images.pexels.com/photos/825661/pexels-photo-825661.jpeg?auto=compress&cs=tinysrgb&w=200",
      },
    },
    items: [{ name: "Margherita", quantity: 1, price: 30 }],
    total: 65.0,
    status: "cancelled",
    placedAt: "2025-11-01T19:45:00.000Z",
  },
];

export default function OrdersScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<OrdersTab>("active");
  const [refreshing, setRefreshing] = useState(false);

  // Replace with real data fetch
  const activeOrders = ACTIVE_ORDERS;
  const pastOrders = PAST_ORDERS;

  const visible = useMemo(
    () => (tab === "active" ? activeOrders : pastOrders),
    [tab, activeOrders, pastOrders],
  );

  const onRefresh = async () => {
    setRefreshing(true);
    // await refetchOrders();
    setTimeout(() => setRefreshing(false), 800);
  };

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 8 }]}>
      <View style={styles.header}>
        <AppText size="header2" style={{ color: COLORS.text }}>
          My orders
        </AppText>
      </View>

      <View style={styles.tabsWrap}>
        <OrdersTabs
          value={tab}
          onChange={setTab}
          activeCount={activeOrders.length}
        />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + 120 },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={COLORS.primary}
            colors={[COLORS.primary]}
          />
        }
      >
        {visible.length === 0 ? (
          <OrdersEmptyState
            icon={tab === "active" ? "bicycle-outline" : "receipt-outline"}
            title={
              tab === "active" ? "No active orders" : "You haven't ordered yet"
            }
            subtitle={
              tab === "active"
                ? "When you place an order, you'll be able to track it here."
                : "Your past orders will appear here once you've eaten."
            }
            ctaLabel="Browse restaurants"
            onCta={() => router.push("/(tabs)")}
          />
        ) : tab === "active" ? (
          <View style={{ gap: 12 }}>
            {(visible as Order[]).map((order) => (
              <ActiveOrderCard
                key={order.id}
                order={order}
                onTrack={() =>
                  router.push({
                    pathname: "/order-tracking",
                    params: { orderId: order.id },
                  })
                }
                onCallCourier={() => {}}
                onChatCourier={() => {}}
              />
            ))}
          </View>
        ) : (
          <View style={{ gap: 10 }}>
            {(visible as Order[]).map((order) => (
              <OrderHistoryRow
                key={order.id}
                order={order}
                onPress={() =>
                  router.push({
                    pathname: "/(screens)/order-details",
                    params: { id: order.id },
                  })
                }
                onReorder={() =>
                  router.push({
                    pathname: "/(tabs)/cart",
                    params: { reorderFrom: order.id },
                  })
                }
              />
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#fff" },
  header: { paddingHorizontal: 16, paddingBottom: 12 },
  tabsWrap: { paddingHorizontal: 16, paddingBottom: 12 },
  scroll: { flex: 1 },
  content: { paddingHorizontal: 16, paddingTop: 4 },
});
