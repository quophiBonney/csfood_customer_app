import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router"; // <-- import Tabs to derive prop types
import type { ComponentProps } from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import AppText from "@/constants/apptext";
import { COLORS } from "@/constants/colors";

type IconName = React.ComponentProps<typeof Ionicons>["name"];

// Derive props from what Expo Router actually passes
type CustomTabBarProps = Parameters<
  NonNullable<ComponentProps<typeof Tabs>["tabBar"]>
>[0];

const TAB_CONFIG: Record<
  string,
  { label: string; icon: IconName; iconActive: IconName }
> = {
  index: { label: "Home", icon: "home-outline", iconActive: "home" },
  search: { label: "Explore", icon: "search-outline", iconActive: "search" },
  cart: { label: "Cart", icon: "cart-outline", iconActive: "cart" },
  orders: { label: "Orders", icon: "receipt-outline", iconActive: "receipt" },
  account: { label: "Profile", icon: "person-outline", iconActive: "person" },
};

const CENTER_ROUTE = "cart";

export default function CustomTabBar({
  state,
  descriptors,
  emitter, // <-- provided by Expo Router
  navigateToTab, // <-- provided by Expo Router
}: CustomTabBarProps) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 8) }]}>
      {state.routes.map((route, index) => {
        const { options } = descriptors[route.key];
        if ((options as any).href === null) return null;

        const config = TAB_CONFIG[route.name];
        if (!config) return null;

        const isFocused = state.index === index;
        const isCenter = route.name === CENTER_ROUTE;

        const onPress = () => {
          const event = emitter.emit({
            type: "tabPress",
            target: route.key,
            canPreventDefault: true,
          });
          if (!isFocused && !event.defaultPrevented) {
            navigateToTab(route.key);
          }
        };

        const onLongPress = () => {
          emitter.emit({ type: "tabLongPress", target: route.key });
        };

        if (isCenter) {
          return (
            <View key={route.key} style={styles.centerSlot}>
              <TouchableOpacity
                activeOpacity={0.9}
                onPress={onPress}
                onLongPress={onLongPress}
                accessibilityRole="button"
                accessibilityState={isFocused ? { selected: true } : {}}
                accessibilityLabel={config.label}
                style={styles.centerButton}
              >
                <Ionicons name={config.iconActive} size={26} color="#fff" />
              </TouchableOpacity>
            </View>
          );
        }

        return (
          <TouchableOpacity
            key={route.key}
            activeOpacity={0.8}
            onPress={onPress}
            onLongPress={onLongPress}
            accessibilityRole="button"
            accessibilityState={isFocused ? { selected: true } : {}}
            accessibilityLabel={config.label}
            style={styles.tab}
          >
            <Ionicons
              name={isFocused ? config.iconActive : config.icon}
              size={22}
              color={isFocused ? COLORS.primary : "#6B6B6B"}
            />
            <AppText
              variant="bold"
              style={[styles.label, isFocused && styles.labelActive]}
            >
              {config.label}
            </AppText>
            <View
              style={[styles.indicator, isFocused && styles.indicatorActive]}
            />
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: "row",
    alignItems: "flex-end",
    backgroundColor: "#FFFFFF",
    paddingTop: 10,
    height: 120,
    elevation: 10,
    overflow: "visible", // lets the center button rise above the bar
  },
  tab: {
    flex: 1,
    alignItems: "center",
    justifyContent: "flex-end",
    paddingBottom: 6,
    marginTop: 30,
  },
  label: {
    marginTop: 3,
    fontSize: 10,
    color: "#6B6B6B",
  },
  labelActive: {
    color: COLORS.primary,
  },
  indicator: {
    marginTop: 4,
    width: 18,
    height: 3,
    borderRadius: 2,
    backgroundColor: "transparent",
  },
  indicatorActive: {
    backgroundColor: COLORS.primary,
  },
  centerSlot: {
    flex: 1,
    alignItems: "center",
    justifyContent: "flex-end",
  },
  centerButton: {
    width: 58,
    height: 58,
    borderRadius: 29,
    marginBottom: 14,
    marginTop: -85, // raises the button above the bar
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 8,
  },
});
