import { SHEET_OVERLAP } from "@/components/menuItem/layout";
import { LinearGradient } from "expo-linear-gradient";
import React from "react";
import {
  Image,
  ImageSourcePropType,
  StyleSheet,
  View,
  ViewStyle,
} from "react-native";

// Darkens top (for back/heart buttons) and bottom (for sheet seam)
const DEFAULT_GRADIENT = [
  "rgba(0,0,0,0.40)",
  "rgba(0,0,0,0)",
  "rgba(0,0,0,0.55)",
] as const;

const DEFAULT_LOCATIONS = [0, 0.5, 1] as const;

type DetailHeaderProps = {
  image: ImageSourcePropType;
  /** Visible image height, exclusive of the sheet overlap. */
  height: number;
  children?: React.ReactNode;
  gradientColors?: readonly [string, string, ...string[]];
  gradientLocations?: readonly [number, number, ...number[]];
  style?: ViewStyle;
};

export default function CategoryHeader({
  image,
  height,
  children,
  gradientColors = DEFAULT_GRADIENT,
  gradientLocations = DEFAULT_LOCATIONS,
  style,
}: DetailHeaderProps) {
  return (
    <View style={[styles.wrap, { height: height + SHEET_OVERLAP }, style]}>
      <Image
        source={image}
        resizeMode="cover"
        style={StyleSheet.absoluteFill}
      />

      <LinearGradient
        colors={gradientColors}
        locations={gradientLocations}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />

      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: "100%",
    overflow: "hidden",
    backgroundColor: "#0F172A",
  },
});
