import React from "react";
import { StyleSheet, Text, View } from "react-native";

const PALETTE = {
  surface: "#ffffff",
  subtext: "#64748b",
  border: "#eef2f7",
};

type Props = {
  title: string;
  /** Overrides the section title colour (used for the danger zone). */
  titleColor?: string;
  children: React.ReactNode;
};

export function SettingsSection({ title, titleColor, children }: Props) {
  const rows = React.Children.toArray(children);
  return (
    <View style={styles.wrap}>
      <Text style={[styles.title, titleColor ? { color: titleColor } : null]}>
        {title}
      </Text>
      <View style={styles.card}>
        {rows.map((child, i) => (
          <React.Fragment key={i}>
            {i > 0 && <View style={styles.divider} />}
            {child}
          </React.Fragment>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  title: {
    fontSize: 11,
    fontWeight: "800",
    color: PALETTE.subtext,
    letterSpacing: 1.4,
    textTransform: "uppercase",
    marginBottom: 8,
    paddingHorizontal: 4,
  },
  card: {
    backgroundColor: PALETTE.surface,
    borderRadius: 16,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: PALETTE.border,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: PALETTE.border,
    marginLeft: 56,
  },
});
