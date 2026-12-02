import CustomTabBar from "@/components/customTab";
import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";

export default function TabLayout() {
  return (
    <Tabs
      tabBar={(props) => {
        // Get the name of the currently active tab
        const currentRouteName = props.state.routes[props.state.index]?.name;

        // Return nothing if we are on the cart screen
        if (currentRouteName === "cart") {
          return null;
        }

        return <CustomTabBar {...props} />;
      }}
      screenOptions={{ headerShown: false }}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="search" />
      <Tabs.Screen
        name="cart"
        options={{
          title: "Cart",
          tabBarStyle: { display: "none" },
          tabBarIcon: () => <Ionicons name="cart" />,
        }}
      />
      <Tabs.Screen name="orders" />
      <Tabs.Screen name="account" />
    </Tabs>
  );
}
