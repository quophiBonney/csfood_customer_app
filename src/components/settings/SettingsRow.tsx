import AppText from "@/constants/apptext";
import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Pressable, StyleSheet, Switch, View } from "react-native";

const PALETTE = {
  text: "#0f172a",
  subtext: "#64748b",
  border: "#eef2f7",
  primary: "#4f46e5",
  danger: "#dc2626",
};

export type SettingsRowProps = {
  icon?: keyof typeof Ionicons.glyphMap;
  iconColor?: string;
  label: string;
  value?: string;
  hint?: string;
  badge?: string;
  badgeColor?: string;
  rightType?: "chevron" | "switch" | "custom" | "none";
  switchValue?: boolean;
  onSwitchChange?: (value: boolean) => void;
  rightCustom?: React.ReactNode;
  onPress?: () => void;
  danger?: boolean;
  disabled?: boolean;
  /** Show a subtle pressed state only when pressable. */
  disabledHint?: string;
};

export function SettingsRow({
  icon,
  iconColor,
  label,
  value,
  hint,
  badge,
  badgeColor,
  rightType = "chevron",
  switchValue,
  onSwitchChange,
  rightCustom,
  onPress,
  danger,
  disabled,
}: SettingsRowProps) {
  const resolvedIconColor =
    iconColor ?? (danger ? PALETTE.danger : PALETTE.primary);
  const pressable = Boolean(onPress) && rightType !== "switch" && !disabled;

  const body = (
    <View style={styles.row}>
      {icon ? (
        <View
          style={[
            styles.iconBox,
            { backgroundColor: `${resolvedIconColor}18` },
          ]}
        >
          <Ionicons name={icon} size={16} color={resolvedIconColor} />
        </View>
      ) : (
        <View style={{ width: 30 }} />
      )}

      <View style={styles.labelBlock}>
        <AppText
          style={[
            styles.label,
            danger && { color: PALETTE.danger },
            disabled && { opacity: 0.45 },
          ]}
          numberOfLines={1}
        >
          {label}
        </AppText>
        {hint && (
          <AppText style={styles.hint} numberOfLines={1}>
            {hint}
          </AppText>
        )}
      </View>

      {value && (
        <AppText style={styles.value} numberOfLines={1}>
          {value}
        </AppText>
      )}

      {badge && (
        <View
          style={[
            styles.badge,
            { backgroundColor: `${badgeColor ?? PALETTE.primary}22` },
          ]}
        >
          <AppText
            style={[styles.badgeText, { color: badgeColor ?? PALETTE.primary }]}
          >
            {badge}
          </AppText>
        </View>
      )}

      {rightType === "switch" && (
        <Switch
          value={Boolean(switchValue)}
          onValueChange={onSwitchChange}
          disabled={disabled}
          trackColor={{
            false: "#e2e8f0",
            true: `${resolvedIconColor}88`,
          }}
          thumbColor={switchValue ? resolvedIconColor : "#ffffff"}
          ios_backgroundColor="#e2e8f0"
        />
      )}

      {rightType === "chevron" && pressable && (
        <Ionicons name="chevron-forward" size={18} color={PALETTE.subtext} />
      )}

      {rightType === "custom" && rightCustom}
    </View>
  );

  if (!pressable) return body;

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => ({
        backgroundColor: pressed ? "#f8fafc" : "transparent",
      })}
    >
      {body}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    paddingHorizontal: 16,
    gap: 14,
    minHeight: 56,
  },
  iconBox: {
    width: 30,
    height: 30,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
  },
  labelBlock: { flex: 1, minWidth: 0 },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: PALETTE.text,
  },
  hint: {
    fontSize: 11.5,
    color: PALETTE.subtext,
    marginTop: 2,
  },
  value: {
    fontSize: 13,
    color: PALETTE.subtext,
    maxWidth: 140,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: "700",
  },
});
