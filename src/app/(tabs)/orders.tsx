import {
  ActiveOrderCard,
  OrderHistoryRow,
  OrdersEmptyState,
  OrdersTabs,
  type OrdersTab,
} from "@/components/orders";
import { OrderSupportCard } from "@/components/orders/ActiveOrderCard";
import OrderDetailsSheet from "@/components/orders/OrderDetailSheet";
import {
  isActiveOrder,
  isPastOrder,
  type Order,
} from "@/components/orders/types";
import AppText from "@/constants/apptext";
import { COLORS } from "@/constants/colors";
import { useAppDispatch, useAppSelector } from "@/store";
import {
  getMyOrders,
  selectOrders,
  selectOrdersError,
  selectOrdersLoading,
} from "@/store/slices/orderSlice";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function OrdersScreen() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const insets = useSafeAreaInsets();

  const orders: Order[] = useAppSelector(selectOrders);
  const loading = useAppSelector(selectOrdersLoading);
  const error = useAppSelector(selectOrdersError);

  const [tab, setTab] = useState<OrdersTab>("active");
  const [refreshing, setRefreshing] = useState(false);
  const [detailsId, setDetailsId] = useState<string | null>(null);

  /* Fetch on every focus so new / updated orders appear immediately. */
  useFocusEffect(
    useCallback(() => {
      dispatch(getMyOrders());
    }, [dispatch]),
  );

  const activeOrders = useMemo(() => orders.filter(isActiveOrder), [orders]);
  const pastOrders = useMemo(() => orders.filter(isPastOrder), [orders]);

  const detailsOrder = useMemo(
    () => orders.find((o) => o._id === detailsId) ?? null,
    [orders, detailsId],
  );

  const visible: Order[] = tab === "active" ? activeOrders : pastOrders;

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await dispatch(getMyOrders()).unwrap();
    } catch {
      /* surfaced through `error` from the slice */
    } finally {
      setRefreshing(false);
    }
  };

  const trackOrder = (order: Order) =>
    router.push({
      pathname: "/order-tracking",
      params: { orderId: order._id },
    });

  // Point this at your support route.
  const openSupport = () => router.push("/(screens)/support");

  const initialLoading = loading && orders.length === 0 && !refreshing;

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 8 }]}>
      <View className="px-3 mb-5 flex flex-row justify-between items-center">
        <TouchableOpacity
          className="flex items-center justify-center rounded-full p-2 bg-white"
          onPress={() => router.push("/(tabs)")}
        >
          <Ionicons name="chevron-back" size={22} />
        </TouchableOpacity>
        <AppText size="header" style={{ color: COLORS.text }}>
          My orders
        </AppText>
        <TouchableOpacity className="rounded-full p-2 bg-white">
          <Ionicons name="call-outline" size={22} />
        </TouchableOpacity>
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
        {initialLoading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={COLORS.primary} />
          </View>
        ) : error && orders.length === 0 ? (
          <View style={styles.center}>
            <AppText
              size="label"
              style={{ color: COLORS.textMuted, textAlign: "center" }}
            >
              {error}
            </AppText>
            <TouchableOpacity
              onPress={onRefresh}
              activeOpacity={0.85}
              style={styles.retry}
            >
              <AppText size="label" style={{ color: COLORS.primary }}>
                Try again
              </AppText>
            </TouchableOpacity>
          </View>
        ) : visible.length === 0 ? (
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
            {visible.map((order: Order) => (
              <ActiveOrderCard
                key={order._id}
                order={order}
                onTrack={() => trackOrder(order)}
                onReceipt={() => setDetailsId(order._id)}
                onPressDetails={() => setDetailsId(order._id)}
              />
            ))}
            <OrderSupportCard onPress={openSupport} />
          </View>
        ) : (
          <View style={{ gap: 10 }}>
            {visible.map((order: Order) => (
              <OrderHistoryRow
                key={order._id}
                order={order}
                onPress={() =>
                  router.push({
                    pathname: "/(screens)/order-details",
                    params: { id: order._id },
                  })
                }
                onReorder={() =>
                  router.push({
                    pathname: "/(tabs)/cart",
                    params: { reorderFrom: order._id },
                  })
                }
              />
            ))}
          </View>
        )}
      </ScrollView>

      <OrderDetailsSheet
        visible={Boolean(detailsOrder)}
        order={detailsOrder}
        onClose={() => setDetailsId(null)}
        onTrack={(order: Order) => {
          setDetailsId(null);
          trackOrder(order);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#FAF9F7" },
  header: { paddingHorizontal: 16, paddingBottom: 12 },
  tabsWrap: { paddingHorizontal: 16, paddingBottom: 12 },
  scroll: { flex: 1 },
  content: { paddingHorizontal: 16, paddingTop: 4 },
  center: {
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    paddingTop: 60,
  },
  retry: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
});
