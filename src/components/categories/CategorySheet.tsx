import { SHEET_OVERLAP } from "@/components/menuItem/layout";
import React from "react";
import { StyleSheet, View, ViewStyle } from "react-native";

type DetailSheetProps = {
  children: React.ReactNode;
  style?: ViewStyle;
};

export default function CategorySheet({ children, style }: DetailSheetProps) {
  return <View style={[styles.sheet, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  sheet: {
    marginTop: -SHEET_OVERLAP,
    flexGrow: 1,
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 15,
    borderTopRightRadius: 15,
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 32,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 8,
  },
});
