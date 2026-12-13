import { LinearGradient } from "expo-linear-gradient";
import { useMemo } from "react";
import { Image, StyleSheet, Text } from "react-native";

type Props = {
  name?: string | null;
  uri?: string | null;
  size?: number;
  primary?: string;
  secondary?: string;
  /** Adds a white ring — matches the profile header style. */
  ring?: boolean;
};

export function InitialsAvatar({
  name,
  uri,
  size = 64,
  primary = "#4f46e5",
  secondary = "#1e1b4b",
  ring = false,
}: Props) {
  const initials = useMemo(() => {
    const clean = (name || "").trim();
    if (!clean) return "?";
    const parts = clean.split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }, [name]);

  const ringStyle = ring
    ? { borderWidth: 3, borderColor: "#ffffff" }
    : undefined;

  if (uri) {
    return (
      <Image
        source={{ uri }}
        style={[
          { width: size, height: size, borderRadius: size / 2 },
          ringStyle,
        ]}
      />
    );
  }

  return (
    <LinearGradient
      colors={[primary, secondary]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[
        styles.circle,
        { width: size, height: size, borderRadius: size / 2 },
        ringStyle,
      ]}
    >
      <Text style={[styles.initials, { fontSize: size * 0.38 }]}>
        {initials}
      </Text>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  circle: { alignItems: "center", justifyContent: "center" },
  initials: { color: "#fff", fontWeight: "900", letterSpacing: 0.5 },
});
