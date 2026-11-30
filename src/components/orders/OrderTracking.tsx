// components/orders/OrderTrackingScreen.tsx
import AppText from "@/constants/apptext";
import { COLORS } from "@/constants/colors";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import {
  Camera,
  GeoJSONSource,
  Layer,
  Map,
  Marker,
} from "@maplibre/maplibre-react-native";
import * as Haptics from "expo-haptics";
import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Dimensions,
  Pressable,
  StyleSheet,
  View,
} from "react-native";
import {
  Gesture,
  GestureDetector,
  GestureHandlerRootView,
} from "react-native-gesture-handler";
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  FadeInUp,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { Order, STATUS_LABEL } from "./types";

const { height: H } = Dimensions.get("window");

const SHEET_HEIGHT = H * 0.8;
const Y_COLLAPSED = H - H * 0.4;
const Y_EXPANDED = H - SHEET_HEIGHT;

// Free, keyless vector style. Swap for your own style URL when you have one.
const MAP_STYLE = "https://tiles.openfreemap.org/styles/liberty";

const DEFAULT_RESTAURANT = { latitude: 5.6037, longitude: -0.187 };
const DEFAULT_DESTINATION = { latitude: 5.6205, longitude: -0.161 };
const DEFAULT_COURIER = { latitude: 5.6115, longitude: -0.1745 };

const STEPS = [
  {
    key: "placed",
    label: "Order placed",
    sub: "We've received your order",
    icon: "receipt-outline",
  },
  {
    key: "preparing",
    label: "Being prepared",
    sub: "The kitchen is on it",
    icon: "flame-outline",
  },
  {
    key: "picked_up",
    label: "Picked up",
    sub: "Your courier has your food",
    icon: "bike-fast",
  },
  {
    key: "on_the_way",
    label: "On the way",
    sub: "Heading to your address",
    icon: "navigate-outline",
  },
  {
    key: "delivered",
    label: "Delivered",
    sub: "Enjoy your meal",
    icon: "checkmark-done-outline",
  },
] as const;

const STEP_FOR_STATUS: Record<string, string> = {
  placed: "placed",
  confirmed: "placed",
  preparing: "preparing",
  ready: "preparing",
  picked_up: "picked_up",
  on_the_way: "on_the_way",
  delivered: "delivered",
  cancelled: "placed",
};

const fmt = (s: number) => {
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${m}:${sec.toString().padStart(2, "0")}`;
};

const initials = (name: string) =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase() ?? "")
    .join("");

function LiveMarker({
  icon = "bike-fast",
}: {
  icon?: keyof typeof MaterialCommunityIcons.glyphMap;
}) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withRepeat(
      withTiming(1, { duration: 2200, easing: Easing.out(Easing.quad) }),
      -1,
      false,
    );
  }, []);
  const ring1 = useAnimatedStyle(() => ({
    transform: [{ scale: interpolate(p.value, [0, 1], [1, 3.4]) }],
    opacity: interpolate(p.value, [0, 0.6, 1], [0.35, 0.15, 0]),
  }));
  const ring2 = useAnimatedStyle(() => ({
    transform: [{ scale: interpolate(p.value, [0, 1], [1, 2.1]) }],
    opacity: interpolate(p.value, [0, 0.6, 1], [0.55, 0.22, 0]),
  }));
  return (
    <View style={lm.wrap}>
      <Animated.View style={[lm.ring, ring1]} />
      <Animated.View style={[lm.ring, ring2]} />
      <View style={lm.core}>
        <MaterialCommunityIcons name={icon} size={18} color="#fff" />
      </View>
    </View>
  );
}

const lm = StyleSheet.create({
  wrap: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  ring: {
    position: "absolute",
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.primary,
  },
  core: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
    borderColor: "#fff",
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.45,
    shadowRadius: 12,
    elevation: 8,
  },
});

function PulsingDot({ color }: { color: string }) {
  const v = useSharedValue(0);
  useEffect(() => {
    v.value = withRepeat(
      withTiming(1, { duration: 1400, easing: Easing.inOut(Easing.ease) }),
      -1,
      true,
    );
  }, []);
  const s = useAnimatedStyle(() => ({
    opacity: interpolate(v.value, [0, 1], [1, 0.35]),
    transform: [{ scale: interpolate(v.value, [0, 1], [1, 0.75]) }],
  }));
  return (
    <Animated.View
      style={[
        { width: 8, height: 8, borderRadius: 4, backgroundColor: color },
        s,
      ]}
    />
  );
}

function TimelineStep({
  step,
  index,
  currentIndex,
  isLast,
}: {
  step: (typeof STEPS)[number];
  index: number;
  currentIndex: number;
  isLast: boolean;
}) {
  const isComplete = index < currentIndex;
  const isActive = index === currentIndex;
  const dotColor = isComplete
    ? "#10B981"
    : isActive
      ? COLORS.primary
      : "#E5E7EB";
  const textColor = index > currentIndex ? COLORS.textMuted : COLORS.text;

  return (
    <View style={styles.tlRow}>
      <View style={styles.tlLeft}>
        <View style={[styles.tlDotOuter, isActive && styles.tlDotOuterActive]}>
          <View style={[styles.tlDot, { backgroundColor: dotColor }]}>
            {isComplete ? (
              <Ionicons name="checkmark" size={11} color="#fff" />
            ) : isActive ? (
              <View style={styles.tlDotInner} />
            ) : null}
          </View>
        </View>
        {!isLast && (
          <View style={styles.tlLine}>
            <Animated.View
              entering={FadeIn.duration(400)}
              style={[
                styles.tlLineFill,
                { height: isComplete ? "100%" : "0%" },
              ]}
            />
          </View>
        )}
      </View>
      <View style={styles.tlContent}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <AppText
            size="bonney"
            style={{ color: textColor, fontWeight: isActive ? "700" : "600" }}
          >
            {step.label}
          </AppText>
          {isActive && <PulsingDot color={COLORS.primary} />}
        </View>
        <AppText size="label" style={{ color: COLORS.textMuted, marginTop: 2 }}>
          {step.sub}
        </AppText>
      </View>
    </View>
  );
}

type Props = {
  order?: Order;
  onBack?: () => void;
  onCallCourier?: () => void;
  onChatCourier?: () => void;
  onSupport?: () => void;
  onShare?: () => void;
};

export default function OrderTracking(props: Props) {
  if (!props.order) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={COLORS.primary} />
      </View>
    );
  }
  return <OrderTrackingView {...props} order={props.order} />;
}

function OrderTrackingView({
  order,
  onBack,
  onCallCourier,
  onChatCourier,
  onSupport,
  onShare,
}: Props & { order: Order }) {
  const [secondsLeft, setSecondsLeft] = useState((order.etaMinutes ?? 25) * 60);

  useEffect(() => {
    if (order.status === "delivered") return;
    const t = setInterval(
      () => setSecondsLeft((s) => Math.max(0, s - 1)),
      1000,
    );
    return () => clearInterval(t);
  }, [order.status]);

  useEffect(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  }, []);

  const translateY = useSharedValue(Y_COLLAPSED);
  const startY = useSharedValue(0);

  const pan = Gesture.Pan()
    .onStart(() => {
      startY.value = translateY.value;
    })
    .onUpdate((e) => {
      const next = startY.value + e.translationY;
      translateY.value = Math.max(Y_EXPANDED, Math.min(Y_COLLAPSED, next));
    })
    .onEnd(() => {
      const mid = (Y_EXPANDED + Y_COLLAPSED) / 2;
      translateY.value = withSpring(
        translateY.value < mid ? Y_EXPANDED : Y_COLLAPSED,
        { damping: 22, stiffness: 180 },
      );
    });

  const sheetStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  const currentKey = STEP_FOR_STATUS[order.status] ?? "placed";
  const currentIndex = Math.max(
    0,
    STEPS.findIndex((s) => s.key === currentKey),
  );
  const isDelivered = order.status === "delivered";
  const showCourier =
    order.courier &&
    (order.status === "picked_up" || order.status === "on_the_way");

  const restaurantCoord =
    (order.restaurant as any).location ?? DEFAULT_RESTAURANT;
  const destinationCoord =
    (order as any).deliveryLocation ?? DEFAULT_DESTINATION;
  const courierCoord = (order.courier as any)?.location ?? DEFAULT_COURIER;

  // MapLibre uses [longitude, latitude]
  const restaurantLngLat: [number, number] = [
    restaurantCoord.longitude,
    restaurantCoord.latitude,
  ];
  const destinationLngLat: [number, number] = [
    destinationCoord.longitude,
    destinationCoord.latitude,
  ];
  const courierLngLat: [number, number] = [
    courierCoord.longitude,
    courierCoord.latitude,
  ];

  const routeGeoJSON = useMemo(
    () => ({
      type: "Feature" as const,
      properties: {},
      geometry: {
        type: "LineString" as const,
        coordinates: [restaurantLngLat, destinationLngLat],
      },
    }),
    [
      restaurantCoord.longitude,
      restaurantCoord.latitude,
      destinationCoord.longitude,
      destinationCoord.latitude,
    ],
  );

  const itemsSummary = useMemo(
    () => order.items.map((i) => `${i.quantity}× ${i.name}`).join(" · "),
    [order.items],
  );

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <View style={styles.root}>
        <Map
          style={StyleSheet.absoluteFill}
          mapStyle={MAP_STYLE}
          compass={false}
          logo={false}
          attribution={false}
        >
          <Camera
            initialViewState={{
              center: destinationLngLat,
              zoom: 13.5,
            }}
          />

          <GeoJSONSource id="route" data={routeGeoJSON}>
            <Layer
              id="route-line"
              type="line"
              layout={{ "line-cap": "round", "line-join": "round" }}
              paint={{
                "line-color": COLORS.primary,
                "line-width": 4,
                "line-dasharray": [0.5, 2],
              }}
            />
          </GeoJSONSource>

          <Marker id="restaurant" lngLat={restaurantLngLat} anchor="bottom">
            <View style={styles.pinRestaurant}>
              <Ionicons name="restaurant" size={14} color="#fff" />
            </View>
          </Marker>

          <Marker id="destination" lngLat={destinationLngLat} anchor="bottom">
            <View style={styles.pinHome}>
              <Ionicons name="home" size={14} color={COLORS.primary} />
            </View>
          </Marker>

          {order.courier && !isDelivered ? (
            <Marker id="courier" lngLat={courierLngLat} anchor="center">
              <LiveMarker />
            </Marker>
          ) : null}
        </Map>

        <Animated.View
          entering={FadeInDown.duration(450)}
          style={styles.header}
        >
          <Pressable
            onPress={onBack}
            hitSlop={10}
            style={({ pressed }) => [
              styles.iconBtn,
              pressed && { opacity: 0.65 },
            ]}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <Ionicons name="chevron-back" size={25} color={COLORS.text} />
          </Pressable>
          <View style={styles.headerPill}>
            <View className="flex flex-row items-center gap-1">
              <PulsingDot color={COLORS.primary} />
              <AppText
                size="label"
                style={{ color: COLORS.text, fontWeight: "600" }}
              >
                {STATUS_LABEL[order.status]}
              </AppText>
            </View>
            <View className="h-3">
              <AppText size="bonney" style={{ color: COLORS.textMuted }}>
                |
              </AppText>
            </View>
            <View>
              <AppText size="label">
                {isDelivered
                  ? "Delivered 🎉"
                  : `Arriving in ${fmt(secondsLeft)}`}
              </AppText>
            </View>
          </View>
          <Pressable
            onPress={onShare}
            hitSlop={10}
            style={({ pressed }) => [
              styles.iconBtn,
              pressed && { opacity: 0.65 },
            ]}
            accessibilityRole="button"
            accessibilityLabel="Share order"
          >
            <Ionicons name="share-outline" size={25} color={COLORS.text} />
          </Pressable>
        </Animated.View>

        <GestureDetector gesture={pan}>
          <Animated.View
            style={[styles.sheet, { height: SHEET_HEIGHT, top: 0 }, sheetStyle]}
          >
            <View style={styles.handle} />
            <View className="flex gap-5 flex-row justify-between items-center">
              <View style={{ flex: 1 }}>
                {showCourier && (
                  <Animated.View entering={FadeInUp.delay(120)}>
                    {/* <View style={styles.courierAvatar}>
                      <AppText
                        size="bonney"
                        style={{ color: COLORS.primary, fontWeight: "800" }}
                      >
                        {initials(order.courier!.name)}
                      </AppText>
                    </View> */}
                    <View>
                      <View className="gap-2">
                        <View className="w-full flex flex-row justify-between items-center mb-4">
                          <View className="flex flex-row items-center gap-2">
                            <View style={styles.courierAvatar}>
                              <AppText
                                size="bonney"
                                style={{
                                  color: COLORS.primary,
                                  fontWeight: "800",
                                }}
                              >
                                {initials(order.courier!.name)}
                              </AppText>
                            </View>
                            <View>
                              <AppText
                                size="bonney"
                                numberOfLines={1}
                                style={{
                                  color: COLORS.text,
                                  fontWeight: "700",
                                }}
                              >
                                {order.courier!.name}
                              </AppText>
                              <AppText
                                size="label"
                                style={{ color: COLORS.textMuted }}
                              >
                                Your Rider
                              </AppText>
                            </View>
                          </View>
                          <View className="border border-gray-200 rounded-3xl flex justify-between items-center flex-row gap-1 p-2 px-2">
                            {onChatCourier ? (
                              <Pressable
                                onPress={onChatCourier}
                                hitSlop={8}
                                style={styles.courierChat}
                                accessibilityRole="button"
                                accessibilityLabel="Chat with courier"
                              >
                                <Ionicons
                                  name="chatbubble-ellipses-outline"
                                  size={18}
                                  color={COLORS.primary}
                                />
                              </Pressable>
                            ) : null}
                            {onCallCourier ? (
                              <Pressable
                                onPress={onCallCourier}
                                hitSlop={8}
                                style={styles.courierBtn}
                                accessibilityRole="button"
                                accessibilityLabel="Call courier"
                              >
                                <Ionicons
                                  name="call-outline"
                                  size={18}
                                  color={COLORS.white}
                                />
                              </Pressable>
                            ) : null}
                          </View>
                        </View>
                      </View>
                    </View>
                  </Animated.View>
                )}
              </View>

              {/* {onSupport ? (
                <Pressable
                  onPress={onSupport}
                  hitSlop={10}
                  style={({ pressed }) => [
                    styles.helpBtn,
                    pressed && { backgroundColor: "#F3F4F6" },
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel="Get help"
                >
                  <Ionicons
                    name="headset-outline"
                    size={18}
                    color={COLORS.text}
                  />
                </Pressable>
              ) : null} */}
            </View>

            {isDelivered && (
              <Animated.View entering={FadeInUp} style={styles.deliveredBanner}>
                <View style={styles.deliveredIcon}>
                  <Ionicons name="checkmark" size={16} color="#fff" />
                </View>
                <View style={{ flex: 1 }}>
                  <AppText
                    size="bonney"
                    style={{ color: COLORS.text, fontWeight: "700" }}
                  >
                    Enjoy your meal
                  </AppText>
                  <AppText
                    size="label"
                    style={{ color: COLORS.textMuted, marginTop: 2 }}
                  >
                    Thanks for ordering with us
                  </AppText>
                </View>
              </Animated.View>
            )}

            <Animated.View
              entering={FadeInUp.delay(220)}
              style={styles.timeline}
            >
              {STEPS.map((step, i) => (
                <TimelineStep
                  key={step.key}
                  step={step}
                  index={i}
                  currentIndex={currentIndex}
                  isLast={i === STEPS.length - 1}
                />
              ))}
            </Animated.View>

            <Animated.View
              entering={FadeInUp.delay(320)}
              style={styles.summary}
            >
              <AppText size="label" style={{ color: COLORS.textMuted }}>
                From {order.restaurant.name}
              </AppText>
              <AppText
                size="label"
                numberOfLines={2}
                style={{ color: COLORS.text, marginTop: 4 }}
              >
                {itemsSummary}
              </AppText>
            </Animated.View>
          </Animated.View>
        </GestureDetector>
      </View>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#F7F8FA" },
  loading: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F7F8FA",
  },
  header: {
    position: "absolute",
    top: 40,
    left: 14,
    right: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  headerPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: "#fff",
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  pinRestaurant: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#111827",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
    borderColor: "#fff",
  },
  pinHome: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
    borderColor: COLORS.primary,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  etaChip: {
    position: "absolute",
    top: 118,
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 999,
    backgroundColor: COLORS.primary,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 8,
  },
  sheet: {
    position: "absolute",
    left: 0,
    right: 0,
    backgroundColor: "#fff",
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 20,
    paddingTop: 8,
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 0.08,
    shadowRadius: 20,
    elevation: 12,
  },
  handle: {
    width: 44,
    height: 5,
    borderRadius: 3,
    backgroundColor: "#E5E7EB",
    alignSelf: "center",
    marginBottom: 16,
  },
  sheetHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 18,
  },
  helpBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#F7F8FA",
    alignItems: "center",
    justifyContent: "center",
  },
  deliveredBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: 14,
    backgroundColor: "#ECFDF5",
    borderWidth: 1,
    borderColor: "#D1FAE5",
    marginBottom: 14,
  },
  deliveredIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#10B981",
    alignItems: "center",
    justifyContent: "center",
  },
  courierCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: 16,
    backgroundColor: "#FFF7ED",
    borderWidth: 1,
    borderColor: "#FFEDD5",
    marginBottom: 20,
  },
  courierAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#FFEDD5",
  },
  courierChat: {
    width: 36,
    height: 36,
    borderRadius: 19,
    backgroundColor: COLORS.faded,
    alignItems: "center",
    justifyContent: "center",
  },
  courierBtn: {
    width: 36,
    height: 36,
    borderRadius: 19,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  timeline: { marginBottom: 20 },
  tlRow: { flexDirection: "row", gap: 14, marginTop: 10 },
  tlLeft: { alignItems: "center", width: 24 },
  tlDotOuter: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  tlDotOuterActive: { backgroundColor: "#FFF7ED" },
  tlDot: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  tlDotInner: { width: 8, height: 8, borderRadius: 4, backgroundColor: "#fff" },
  tlLine: {
    width: 2,
    flex: 1,
    backgroundColor: "#F1F2F4",
    marginVertical: 4,
    borderRadius: 1,
    overflow: "hidden",
  },
  tlLineFill: { width: "100%", backgroundColor: "#10B981", borderRadius: 1 },
  tlContent: { flex: 1, paddingBottom: 18, paddingTop: 1 },
  summary: {
    padding: 14,
    borderRadius: 14,
    backgroundColor: "#F7F8FA",
    marginBottom: 32,
  },
});
