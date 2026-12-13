import AppText from "@/constants/apptext";
import { COLORS } from "@/constants/colors";
import { orderBranchName, orderTotalMinor } from "@/store/slices/orderSlice";
import { Ionicons } from "@expo/vector-icons";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  Animated,
  Linking,
  Modal,
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  formatMinor,
  formatOrderDate,
  isActiveOrder,
  isFailedOrder,
  Order,
  orderCourier,
  orderCurrency,
  orderDeliveryInfo,
  orderLines,
  orderNote,
  orderPaymentInfo,
  orderPricingRows,
  orderRestaurantName,
  statusLabel,
} from "./types";

type Props = {
  visible: boolean;
  order: Order | null;
  onClose: () => void;
  onTrack?: (order: Order) => void;
};

export default function OrderDetailsSheet({
  visible,
  order,
  onClose,
  onTrack,
}: Props) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();

  // Keep the last order so content doesn't vanish while the sheet slides out.
  const lastOrder = useRef<Order | null>(null);
  if (order) lastOrder.current = order;
  const shown = order ?? lastOrder.current;

  const [mounted, setMounted] = useState(visible);
  const translateY = useRef(new Animated.Value(height)).current;
  const backdrop = useRef(new Animated.Value(0)).current;

  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (visible) {
      setMounted(true);
      Animated.parallel([
        Animated.timing(backdrop, {
          toValue: 1,
          duration: 220,
          useNativeDriver: true,
        }),
        Animated.timing(translateY, {
          toValue: 0,
          duration: 280,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(backdrop, {
          toValue: 0,
          duration: 180,
          useNativeDriver: true,
        }),
        Animated.timing(translateY, {
          toValue: height,
          duration: 220,
          useNativeDriver: true,
        }),
      ]).start(({ finished }) => {
        if (finished) setMounted(false);
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onPanResponderMove: (_, g) => {
          if (g.dy > 0) translateY.setValue(g.dy);
        },
        onPanResponderRelease: (_, g) => {
          if (g.dy > 100 || g.vy > 0.9) {
            onCloseRef.current();
          } else {
            Animated.spring(translateY, {
              toValue: 0,
              useNativeDriver: true,
            }).start();
          }
        },
        onPanResponderTerminate: () => {
          Animated.spring(translateY, {
            toValue: 0,
            useNativeDriver: true,
          }).start();
        },
      }),
    [translateY],
  );

  return (
    <Modal
      visible={mounted}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.root}>
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            styles.backdrop,
            { opacity: backdrop },
          ]}
        >
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={onClose}
            accessibilityLabel="Close order details"
          />
        </Animated.View>

        <Animated.View
          style={[
            styles.sheet,
            { maxHeight: height * 0.88, transform: [{ translateY }] },
          ]}
        >
          <View {...pan.panHandlers} style={styles.grabArea}>
            <View style={styles.handle} />
          </View>

          {shown ? (
            <SheetBody
              order={shown}
              bottomInset={insets.bottom}
              onClose={onClose}
              onTrack={onTrack}
            />
          ) : null}
        </Animated.View>
      </View>
    </Modal>
  );
}

/* ────────────────────────────────────────────────────────────────
 * Body
 * ──────────────────────────────────────────────────────────────── */

function SheetBody({
  order,
  bottomInset,
  onClose,
  onTrack,
}: {
  order: Order;
  bottomInset: number;
  onClose: () => void;
  onTrack?: (order: Order) => void;
}) {
  const currency = orderCurrency(order);
  const name = orderRestaurantName(order, orderBranchName(order));
  const lines = orderLines(order);
  const pricingRows = orderPricingRows(order);
  const delivery = orderDeliveryInfo(order);
  const payment = orderPaymentInfo(order);
  const courier = orderCourier(order);
  const note = orderNote(order);
  const placed = formatOrderDate(order.createdAt);
  const failed = isFailedOrder(order);
  const delivered = String(order.status) === "delivered";
  const canTrack = Boolean(onTrack) && isActiveOrder(order);

  const pillStyle = failed
    ? styles.pillFailed
    : delivered
      ? styles.pillDelivered
      : null;
  const pillColor = failed ? "#DC2626" : delivered ? "#16A34A" : COLORS.primary;

  return (
    <>
      <View style={styles.header}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <AppText size="bonney" numberOfLines={1} style={styles.title}>
            {name}
          </AppText>
          <AppText size="label" style={{ color: COLORS.textMuted }}>
            #{order.orderNumber}
            {placed ? ` · ${placed}` : ""}
          </AppText>
        </View>

        <TouchableOpacity
          onPress={onClose}
          style={styles.closeBtn}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel="Close"
        >
          <Ionicons name="close" size={18} color={COLORS.text} />
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: canTrack ? 12 : bottomInset + 20 },
        ]}
      >
        <View style={[styles.pill, pillStyle]}>
          <AppText size="label" style={{ color: pillColor, fontWeight: "600" }}>
            {statusLabel(order.status)}
          </AppText>
        </View>

        <Section title="Items">
          {lines.length === 0 ? (
            <AppText size="label" style={{ color: COLORS.textMuted }}>
              No items on this order.
            </AppText>
          ) : (
            lines.map((line) => (
              <View key={line.key} style={styles.itemRow}>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <AppText size="label" style={styles.itemName}>
                    {line.quantity}× {line.name}
                  </AppText>
                  {line.modifiers.map((m) => (
                    <AppText
                      key={m.name}
                      size="caption2"
                      style={{ color: COLORS.textMuted, marginTop: 2 }}
                    >
                      + {m.name}
                      {m.priceMinor > 0
                        ? ` (${formatMinor(m.priceMinor, currency)})`
                        : ""}
                    </AppText>
                  ))}
                  {line.notes ? (
                    <AppText
                      size="caption2"
                      style={{
                        color: COLORS.textMuted,
                        marginTop: 2,
                        fontStyle: "italic",
                      }}
                    >
                      “{line.notes}”
                    </AppText>
                  ) : null}
                </View>
                <AppText size="label" style={styles.itemTotal}>
                  {formatMinor(line.lineTotalMinor, currency)}
                </AppText>
              </View>
            ))
          )}
        </Section>

        {delivery.typeLabel || delivery.address ? (
          <Section title={delivery.typeLabel || "Delivery"}>
            {delivery.address ? (
              <Row label="Address" value={delivery.address} />
            ) : null}
            {delivery.recipientName ? (
              <Row label="Recipient" value={delivery.recipientName} />
            ) : null}
            {delivery.recipientPhone ? (
              <Row label="Phone" value={delivery.recipientPhone} />
            ) : null}
          </Section>
        ) : null}

        {courier ? (
          <Section title="Courier">
            <Row label="Name" value={courier.name} />
            {courier.phone ? (
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => Linking.openURL(`tel:${courier.phone}`)}
                accessibilityRole="button"
                accessibilityLabel={`Call ${courier.name}`}
              >
                <Row label="Phone" value={courier.phone} link />
              </TouchableOpacity>
            ) : null}
          </Section>
        ) : null}

        <Section title="Payment">
          {payment.methodLabel ? (
            <Row label="Method" value={payment.methodLabel} />
          ) : null}
          {payment.loyaltyCardLast4 ? (
            <Row
              label="Loyalty card"
              value={`•••• ${payment.loyaltyCardLast4}`}
            />
          ) : null}
          {payment.statusLabel ? (
            <Row
              label="Status"
              value={payment.statusLabel}
              valueColor={payment.paid ? "#16A34A" : COLORS.text}
            />
          ) : null}
          {payment.reference ? (
            <Row label="Reference" value={payment.reference} />
          ) : null}
        </Section>

        <Section title="Summary">
          {pricingRows.map((r) => (
            <Row
              key={r.label}
              label={r.label}
              value={`${r.deduction ? "- " : ""}${formatMinor(
                r.amountMinor,
                currency,
              )}`}
              valueColor={r.deduction ? COLORS.primary : undefined}
            />
          ))}
          <View style={styles.totalRow}>
            <AppText size="bonney" style={{ color: COLORS.text }}>
              Total
            </AppText>
            <AppText size="bonney" style={styles.totalValue}>
              {formatMinor(orderTotalMinor(order), currency)}
            </AppText>
          </View>
        </Section>

        {note ? (
          <Section title="Note">
            <AppText size="label" style={{ color: COLORS.text }}>
              {note}
            </AppText>
          </Section>
        ) : null}
      </ScrollView>

      {canTrack ? (
        <View style={[styles.footer, { paddingBottom: bottomInset + 12 }]}>
          <TouchableOpacity
            onPress={() => onTrack?.(order)}
            style={styles.cta}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel="Track live order"
          >
            <Ionicons name="navigate" size={17} color="#FFFFFF" />
            <AppText size="bonney" style={styles.ctaText}>
              Track order
            </AppText>
          </TouchableOpacity>
        </View>
      ) : null}
    </>
  );
}

/* ────────────────────────────────────────────────────────────────
 * Small pieces
 * ──────────────────────────────────────────────────────────────── */

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <AppText size="label" style={styles.sectionTitle}>
        {title.toUpperCase()}
      </AppText>
      <View style={styles.sectionBody}>{children}</View>
    </View>
  );
}

function Row({
  label,
  value,
  valueColor,
  link,
}: {
  label: string;
  value: string;
  valueColor?: string;
  link?: boolean;
}) {
  return (
    <View style={styles.row}>
      <AppText size="label" style={{ color: COLORS.textMuted }}>
        {label}
      </AppText>
      <AppText
        size="label"
        style={[
          styles.rowValue,
          { color: link ? COLORS.primary : (valueColor ?? COLORS.text) },
        ]}
      >
        {value}
      </AppText>
    </View>
  );
}

/* ────────────────────────────────────────────────────────────────
 * Styles
 * ──────────────────────────────────────────────────────────────── */

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: "flex-end" },
  backdrop: { backgroundColor: "rgba(17,24,39,0.45)" },

  sheet: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    overflow: "hidden",
  },
  grabArea: {
    alignItems: "center",
    paddingTop: 10,
    paddingBottom: 8,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#E5E7EB",
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  title: { color: COLORS.text, fontWeight: "700" },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#F3F4F6",
    alignItems: "center",
    justifyContent: "center",
  },

  content: { paddingHorizontal: 16, gap: 14 },

  pill: {
    alignSelf: "flex-start",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: "#FFF6EC",
    borderWidth: 1,
    borderColor: "#FDE5CC",
  },
  pillFailed: { backgroundColor: "#FEE2E2", borderColor: "#FECACA" },
  pillDelivered: { backgroundColor: "#DCFCE7", borderColor: "#BBF7D0" },

  section: { gap: 8 },
  sectionTitle: {
    color: COLORS.textMuted,
    fontSize: 11,
    letterSpacing: 0.8,
    fontWeight: "600",
  },
  sectionBody: {
    backgroundColor: "#F9FAFB",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#F3F4F6",
    padding: 12,
    gap: 10,
  },

  itemRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 12,
  },
  itemName: { color: COLORS.text, fontWeight: "600" },
  itemTotal: {
    color: COLORS.text,
    fontWeight: "600",
    fontVariant: ["tabular-nums"],
  },

  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 16,
  },
  rowValue: {
    flex: 1,
    textAlign: "right",
    fontWeight: "600",
    fontVariant: ["tabular-nums"],
  },

  totalRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 10,
    marginTop: 2,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "#E5E7EB",
  },
  totalValue: {
    color: COLORS.primary,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },

  footer: {
    paddingHorizontal: 16,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "#E5E7EB",
    backgroundColor: "#FFFFFF",
  },
  cta: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    height: 48,
    borderRadius: 14,
    backgroundColor: COLORS.primary,
  },
  ctaText: { color: "#FFFFFF", fontWeight: "700" },
});
