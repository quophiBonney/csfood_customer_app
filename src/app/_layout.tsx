import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
} from "@expo-google-fonts/inter";
import { useFonts } from "expo-font";
import { Stack, router, useSegments } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { Provider, useDispatch, useSelector } from "react-redux";
import { PersistGate } from "redux-persist/integration/react";
import { COLORS } from "../constants/colors";
import "../global.css";
import type { AppDispatch, RootState } from "../store";
import { persistor, store } from "../store";
import { initializeAuth, logoutUser } from "../store/slices/authSlice";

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
  const dispatch = useDispatch<AppDispatch>();
  const segments = useSegments();
  const { user, isAuthenticated } = useSelector(
    (state: RootState) => state.auth,
  );

  // True once the stored tokens have been checked against the backend (/auth/me).
  // Tokens live in SecureStore (not redux-persist), so this is the single source
  // of truth for "is this person signed in" on app start.
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    let active = true;
    dispatch(initializeAuth()).finally(() => {
      if (active) setAuthReady(true);
    });
    return () => {
      active = false;
    };
  }, [dispatch]);

  // Route guard
  //   not signed in            → login
  //   signed in, unverified    → OTP screen
  //   signed in, verified      → home (tabs)
  useEffect(() => {
    if (!authReady) return;

    const [group, screen] = segments as string[];
    const inAuthGroup = group === "(auth)";
    const onVerifyScreen = inAuthGroup && screen === "verifyotp";

    // The backend lets any account type log in; this is the customer app.
    if (isAuthenticated && user && user.type !== "customer") {
      dispatch(logoutUser());
      return;
    }

    if (!isAuthenticated) {
      if (!inAuthGroup) router.replace("/login");
      return;
    }

    // Backend issues tokens to "pending_verification" users on login,
    // so keep them on the OTP screen until the email is verified.
    if (user?.status === "pending_verification") {
      if (!onVerifyScreen) {
        router.replace({
          pathname: "/verifyotp",
          params: { email: user.email },
        });
      }
      return;
    }

    if (inAuthGroup) router.replace("/(tabs)");
  }, [authReady, isAuthenticated, user, segments, dispatch]);

  return (
    <>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(auth)" />
        {/* Contains login.tsx, signup.tsx, verifyotp.tsx, etc. */}
        <Stack.Screen name="(tabs)" />
      </Stack>
      <StatusBar style="auto" />

      {/* Cover the stack until we know where to send the user (avoids a login flash) */}
      {!authReady && (
        <View style={StyleSheet.absoluteFill}>
          <AppLoader />
        </View>
      )}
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
