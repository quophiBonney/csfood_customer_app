import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
} from "@expo-google-fonts/inter";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { Provider } from "react-redux";
import { PersistGate } from "redux-persist/integration/react";
import { COLORS } from "../constants/colors";
import "../global.css";
import { persistor, store } from "../store";

SplashScreen.preventAutoHideAsync().catch(() => {});

function AppLoader() {
  return (
    <View style={styles.loaderContainer}>
      <ActivityIndicator size="large" color={COLORS.primary} />
      <Text style={styles.loaderTitle}>Loading FreshMart</Text>
      <Text style={styles.loaderSubtitle}>Preparing your experience...</Text>
    </View>
  );
}

function RootNavigator() {
  // 1. Get the user state from Redux.
  // const { user } = useSelector((state: RootState) => state.auth);

  // 2. Render the Stack declaratively. No useEffect needed.
  return (
    <>
      <Stack screenOptions={{ headerShown: false }}>
        {/* <Stack.Protected guard={!user}> */}
        <Stack.Screen name="(auth)" />
        {/* Contains login.tsx, verifyotp.tsx, etc. */}
        {/* </Stack.Protected> */}
        {/* <Stack.Protected guard={!!user}> */}
        <Stack.Screen name="(tabs)" />
        {/* </Stack.Protected> */}
      </Stack>
      <StatusBar style="auto" />
    </>
  );
}
export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  const [persistReady, setPersistReady] = useState(false);

  useEffect(() => {
    if (fontsLoaded && persistReady) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [fontsLoaded, persistReady]);

  if (!fontsLoaded) {
    return <AppLoader />;
  }

  return (
    <View style={styles.appRoot}>
      <Provider store={store}>
        <PersistGate
          loading={<AppLoader />}
          persistor={persistor}
          onBeforeLift={() => setPersistReady(true)}
        >
          <GestureHandlerRootView style={{ flex: 1 }}>
            <RootNavigator />
          </GestureHandlerRootView>
        </PersistGate>
      </Provider>
    </View>
  );
}

const styles = StyleSheet.create({
  appRoot: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  loaderContainer: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  loaderTitle: {
    marginTop: 14,
    fontSize: 18,
    color: "#111827",
    textAlign: "center",
    fontFamily: "Inter_700Bold",
  },
  loaderSubtitle: {
    marginTop: 6,
    fontSize: 13,
    color: "#6B7280",
    textAlign: "center",
    fontFamily: "Inter_500Medium",
  },
});
