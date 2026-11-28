import { COLORS } from "@/constants/colors";
import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, View } from "react-native";
import { ACTIVE_STEPS, OrderStatus } from "./types";

type Step = {
  status: OrderStatus;
  icon: keyof typeof Ionicons.glyphMap;
  activeIcon: keyof typeof Ionicons.glyphMap;
};

const STEPS: Step[] = [
  { status: "confirmed", icon: "receipt-outline", activeIcon: "receipt" },
  { status: "preparing", icon: "flame-outline", activeIcon: "flame" },
  { status: "on_the_way", icon: "bicycle-outline", activeIcon: "bicycle" },
  {
    status: "delivered",
    icon: "checkmark-circle-outline",
    activeIcon: "checkmark-circle",
  },
];

type Props = {
  status: OrderStatus;
};

export default function OrderStatusStepper({ status }: Props) {
  // "picked_up" maps visually onto the "on_the_way" step.
  const effectiveStatus: OrderStatus =
    status === "picked_up" ? "on_the_way" : status;

  const currentIndex = Math.max(0, ACTIVE_STEPS.indexOf(effectiveStatus));

  return (
    <View style={styles.row}>
      {STEPS.map((step, index) => {
        const done = index < currentIndex;
        const active = index === currentIndex;
        const highlighted = done || active;

        return (
          <View key={step.status} style={styles.stepWrap}>
            <View style={styles.iconRow}>
              <View style={[styles.dot, highlighted && styles.dotHighlighted]}>
                <Ionicons
                  name={highlighted ? step.activeIcon : step.icon}
                  size={16}
                  color={highlighted ? "#fff" : "#9CA3AF"}
                />
              </View>

              {index < STEPS.length - 1 && (
                <View
                  style={[
                    styles.connector,
                    index < currentIndex && styles.connectorDone,
                  ]}
                />
              )}
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
  },
  stepWrap: { flex: 1, alignItems: "flex-start" },
  iconRow: {
    flexDirection: "row",
    alignItems: "center",
    width: "100%",
  },
  dot: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#F3F4F6",
    alignItems: "center",
    justifyContent: "center",
  },
  dotHighlighted: { backgroundColor: COLORS.primary },
  connector: {
    flex: 1,
    height: 2,
    backgroundColor: "#F3F4F6",
    marginHorizontal: 4,
  },
  connectorDone: { backgroundColor: COLORS.primary },
});
