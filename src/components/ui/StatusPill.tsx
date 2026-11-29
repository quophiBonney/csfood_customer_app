import { STATUS_LABEL } from "@/components/orders/types";
import AppText from "@/constants/apptext";
import { COLORS } from "@/constants/colors";
import { StyleSheet, View } from "react-native";

const THEME: Record<string, { fg: string; bg: string }> = {
  placed: { fg: "#1D4ED8", bg: "#EFF6FF" },
  confirmed: { fg: "#1D4ED8", bg: "#EFF6FF" },
  preparing: { fg: "#B45309", bg: "#FFF7ED" },
  ready: { fg: "#B45309", bg: "#FFF7ED" },
  picked_up: { fg: "#7C3AED", bg: "#F5F3FF" },
  on_the_way: { fg: COLORS.primary, bg: "#FFF7ED" },
  delivered: { fg: "#047857", bg: "#ECFDF5" },
  cancelled: { fg: "#B91C1C", bg: "#FEF2F2" },
};

export function StatusPill({
  status,
  tone = "light",
}: {
  status: string;
  tone?: "light" | "solid";
}) {
  const t = THEME[status] ?? { fg: COLORS.primary, bg: "#FFF7ED" };
  const bg = tone === "solid" ? t.fg : t.bg;
  const fg = tone === "solid" ? "#fff" : t.fg;

  return (
    <View style={[s.pill, { backgroundColor: bg }]}>
      <View style={[s.dot, { backgroundColor: fg }]} />
      <AppText size="label" style={{ color: fg, fontWeight: "700" }}>
        {STATUS_LABEL[status]}
      </AppText>
    </View>
  );
}

const s = StyleSheet.create({
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  dot: { width: 6, height: 6, borderRadius: 3 },
});
