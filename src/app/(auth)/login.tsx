import AppText from "@/constants/apptext";
import { COLORS } from "@/constants/colors";
// ⚠️ Adjust these import paths to match your project.
import type { AppDispatch } from "@/store";
import { clearAuthError, login } from "@/store/slices/authSlice";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  ImageBackground,
  Keyboard,
  KeyboardAvoidingView,
  LayoutChangeEvent,
  Platform,
  StatusBar as RNStatusBar,
  ScrollView,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from "react-native";
import { useDispatch } from "react-redux";

const CARD_OVERLAP = 40;

// Higher = blurrier. Around 4-8 looks good; Android may need slightly higher values.
const HERO_BLUR = 2;

// Swap with a local image if you prefer: require("../../assets/images/restaurant.jpg")
const HERO_IMAGE = require("@/assets/images/real_login.png");

const HERO_GRADIENT = [
  "rgba(240, 90, 40, 0.25)",
  "rgba(240, 90, 40, 0.25)",
  "rgba(240, 90, 40, 0.95)",
] as const;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type FocusedField = "email" | "password" | null;

const TOP_INSET =
  Platform.OS === "ios" ? 50 : (RNStatusBar.currentHeight ?? 24) + 8;

export default function Login() {
  const router = useRouter();
  const dispatch = useDispatch<AppDispatch>();
  const { height } = useWindowDimensions();
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const passwordRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const cardY = useRef<number>(0);

  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [focused, setFocused] = useState<FocusedField>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [keyboardVisible, setKeyboardVisible] = useState<boolean>(false);
  const [viewportHeight, setViewportHeight] = useState<number>(height);

  const heroHeight = Math.max(height * 0.4, 330);
  const canSubmit = email.trim().length > 0 && password.length > 0 && !loading;

  // Start each visit to this screen with a clean auth error
  useEffect(() => {
    dispatch(clearAuthError());
  }, [dispatch]);

  // Slide the form card to the top of the screen (under the status bar)
  const scrollToForm = () => {
    scrollRef.current?.scrollTo({
      y: Math.max(cardY.current - TOP_INSET, 0),
      animated: true,
    });
  };

  // Keyboard show/hide: same behavior no matter which field opens it
  useEffect(() => {
    const showEvent =
      Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent =
      Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";

    const showSub = Keyboard.addListener(showEvent, () => {
      setKeyboardVisible(true);
      setTimeout(scrollToForm, 120);
    });
    const hideSub = Keyboard.addListener(hideEvent, () => {
      setKeyboardVisible(false);
      scrollRef.current?.scrollTo({ y: 0, animated: true });
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  // Used by BOTH fields, also handles switching email -> password
  // while the keyboard is already open
  const handleFocus = (field: Exclude<FocusedField, null>) => {
    setFocused(field);
    setTimeout(scrollToForm, 150);
  };

  const handleBlur = () => setFocused(null);

  // Clears the banner as soon as the user starts fixing something
  const withClear =
    (setter: (v: string) => void) =>
    (value: string): void => {
      if (formError) setFormError(null);
      setter(value);
    };

  const handleSignIn = async (): Promise<void> => {
    if (!canSubmit) return;

    if (!EMAIL_RE.test(email.trim())) {
      setFormError("Enter a valid email address.");
      return;
    }

    try {
      setLoading(true);
      setFormError(null);
      Keyboard.dismiss();

      const result = await dispatch(login({ email, password }));

      if (login.rejected.match(result)) {
        setFormError(
          result.payload?.message ?? "Sign in failed. Please try again.",
        );
      }
      // On success there is nothing to do here: the tokens are saved securely
      // on the device and the root layout sees the signed-in user and moves
      // them to the home screen (or to the OTP screen if the email is still
      // unverified). They stay signed in on later app launches.
    } finally {
      setLoading(false);
    }
  };

  const onCardLayout = (e: LayoutChangeEvent) => {
    cardY.current = e.nativeEvent.layout.y;
  };

  return (
    <KeyboardAvoidingView style={styles.root} behavior="padding">
      <StatusBar style="light" />
      <ScrollView
        ref={scrollRef}
        style={styles.scroll}
        contentContainerStyle={styles.content}
        onLayout={(e) => setViewportHeight(e.nativeEvent.layout.height)}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode={Platform.OS === "ios" ? "interactive" : "on-drag"}
        bounces={false}
        overScrollMode="never"
        showsVerticalScrollIndicator={false}
      >
        {/* Hero with blurred restaurant image + brand gradient overlay */}
        <View style={[styles.heroWrap, { height: heroHeight }]}>
          <ImageBackground
            source={HERO_IMAGE}
            resizeMode="contain"
            // blurRadius={HERO_BLUR}
            // Slight scale hides the faded edges that blur creates
            className="!w-full"
            imageStyle={styles.heroImage}
            style={[styles.hero, { paddingBottom: CARD_OVERLAP + 8 }]}
          >
            <LinearGradient
              colors={HERO_GRADIENT}
              locations={[0, 0.55, 1]}
              style={StyleSheet.absoluteFill}
            />
          </ImageBackground>
        </View>

        {/* Card overlapping the hero */}
        <View
          className="px-6 pb-8 pt-8"
          onLayout={onCardLayout}
          style={[
            styles.card,
            // Gives the scroll view enough room to lift the card to the top
            keyboardVisible && { minHeight: viewportHeight },
          ]}
        >
          <View className="mb-7 items-center">
            <AppText size="header" style={styles.title}>
              Welcome Back
            </AppText>
            <AppText size="caption" className="mt-1 text-center text-gray-500">
              Sign in to continue enjoying the best meals.
            </AppText>
          </View>

          {/* Email */}
          <View
            className="mb-4 h-[52px] flex-row items-center rounded-xl pl-4 pr-2"
            style={[styles.input, focused === "email" && styles.inputFocused]}
          >
            <TextInput
              placeholder="Email"
              placeholderTextColor="#9CA3AF"
              value={email}
              onChangeText={withClear(setEmail)}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              textContentType="emailAddress"
              returnKeyType="next"
              blurOnSubmit={false}
              onSubmitEditing={() => passwordRef.current?.focus()}
              onFocus={() => handleFocus("email")}
              onBlur={handleBlur}
              className="flex-1 text-base text-gray-900"
              style={styles.innerInput}
            />
          </View>

          {/* Password */}
          <View
            className="mb-3 h-[52px] flex-row items-center rounded-xl pl-4 pr-2"
            style={[
              styles.input,
              focused === "password" && styles.inputFocused,
            ]}
          >
            <TextInput
              ref={passwordRef}
              placeholder="Password"
              placeholderTextColor="#9CA3AF"
              value={password}
              onChangeText={withClear(setPassword)}
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="password"
              textContentType="password"
              returnKeyType="done"
              onSubmitEditing={handleSignIn}
              onFocus={() => handleFocus("password")}
              onBlur={handleBlur}
              className="flex-1 text-base text-gray-900"
              style={styles.innerInput}
            />
            <TouchableOpacity
              onPress={() => setShowPassword((v) => !v)}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              accessibilityRole="button"
              accessibilityLabel={
                showPassword ? "Hide password" : "Show password"
              }
              className="px-2"
            >
              <Ionicons
                name={showPassword ? "eye-off-outline" : "eye-outline"}
                size={22}
                color={focused === "password" ? COLORS.primary : "#9CA3AF"}
              />
            </TouchableOpacity>
          </View>

          <TouchableOpacity className="mb-3 self-end" activeOpacity={0.7}>
            <AppText size="label" className="text-gray-500">
              Forgot your password?
            </AppText>
          </TouchableOpacity>

          {/* Error banner (wrong password, locked account, network error…) */}
          <View className="mb-3 min-h-[20px]">
            {formError ? (
              <AppText
                size="caption"
                style={styles.errorText}
                accessibilityLiveRegion="polite"
              >
                {formError}
              </AppText>
            ) : null}
          </View>

          {/* Sign in */}
          <TouchableOpacity
            onPress={handleSignIn}
            disabled={!canSubmit}
            activeOpacity={0.85}
            className="h-[52px] items-center justify-center rounded-xl"
            style={[styles.button, !canSubmit && styles.buttonDisabled]}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <AppText size="bonney" className="text-base font-bold text-white">
                Sign In
              </AppText>
            )}
          </TouchableOpacity>

          {/* Footer */}
          <View className="mt-8 flex-row items-center justify-center gap-1">
            <AppText size="body" className="text-gray-500">
              Don't have an account?
            </AppText>
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => router.push("/(auth)/signup")}
            >
              <AppText size="label" style={styles.link}>
                Sign Up
              </AppText>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#FFFFFF" },
  scroll: { flex: 1 },
  content: { flexGrow: 1 },

  // Clips the scaled/blurred image so it never bleeds outside the hero
  heroWrap: {
    width: "100%",
    overflow: "hidden",
    backgroundColor: COLORS.primary,
  },

  hero: {
    flex: 1,
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    paddingTop: TOP_INSET,
  },

  heroImage: {
    transform: [{ scale: 1.15 }],
  },

  card: {
    flexGrow: 1,
    marginTop: -CARD_OVERLAP,
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 8,
  },

  title: { color: COLORS.primary },
  link: { color: COLORS.primary },
  errorText: { color: "#DC2626" },

  // Shared field container (email + password use the exact same style)
  input: {
    backgroundColor: "#F9FAFB",
    borderWidth: 1.5,
    borderColor: "#E5E7EB",
  },
  inputFocused: {
    borderColor: COLORS.primary,
    backgroundColor: "#FFFFFF",
  },
  innerInput: {
    paddingVertical: 0,
    includeFontPadding: false,
    height: "100%",
  },

  button: {
    backgroundColor: COLORS.primary,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 4,
  },
  buttonDisabled: {
    opacity: 0.5,
    shadowOpacity: 0,
    elevation: 0,
  },
});
