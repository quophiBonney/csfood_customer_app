import AppText from "@/constants/apptext";
import { COLORS } from "@/constants/colors";
import { StyleSheet, TouchableOpacity, View } from "react-native";

export type OrdersTab = "active" | "past";

type Props = {
  value: OrdersTab;
  onChange: (next: OrdersTab) => void;
  activeCount?: number;
};

const TABS: { key: OrdersTab; label: string }[] = [
  { key: "active", label: "Active" },
  { key: "past", label: "Past" },
];

export default function OrdersTabs({ value, onChange, activeCount }: Props) {
  return (
    <View style={styles.wrap}>
      {TABS.map((tab) => {
        const active = tab.key === value;
        return (
          <TouchableOpacity
            key={tab.key}
            onPress={() => onChange(tab.key)}
            activeOpacity={0.85}
            style={[styles.tab, active && styles.tabActive]}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
          >
            <AppText
              size="label2"
              style={[styles.label, active && styles.labelActive]}
            >
              {tab.label}
            </AppText>
            {tab.key === "active" && activeCount ? (
              <View style={[styles.badge, active && styles.badgeActive]}>
                <AppText
                  size="label"
                  style={{ color: active ? "#fff" : COLORS.text }}
                >
                  {activeCount}
                </AppText>
              </View>
            ) : null}
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: "row",
    backgroundColor: "#F3F4F6",
    borderRadius: 12,
    padding: 4,
    gap: 4,
  },
  tab: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    height: 40,
    borderRadius: 9,
  },
  tabActive: {
    backgroundColor: "#fff",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  label: { color: COLORS.textMuted },
  labelActive: { color: COLORS.text },
  badge: {
    minWidth: 20,
    height: 20,
    paddingHorizontal: 6,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#E5E7EB",
  },
  badgeActive: { backgroundColor: COLORS.primary },
});
