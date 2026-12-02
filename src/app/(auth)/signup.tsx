import AppText from "@/constants/apptext";
// ⚠️ Adjust these two import paths to match your project.
import type { AppDispatch } from "@/store";
import { clearAuthError, register } from "@/store/slices/authSlice";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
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

const BRAND = "#F05A28";
const CARD_OVERLAP = 40;

// Matches backend registerSchema: password min 10 / max 200
const PASSWORD_MIN = 10;
const PASSWORD_MAX = 200;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// From src/app/(auth)/signup.tsx the project root is three levels up.
// Adjust the number of ../ if your file lives somewhere else.
const HERO_IMAGE = require("@/assets/images/real_signup.png");

const HERO_GRADIENT = [
  "rgba(240, 90, 40, 0.25)",
  "rgba(240, 90, 40, 0.25)",
  "rgba(240, 90, 40, 0.95)",
] as const;

type FieldName = "firstName" | "lastName" | "phone" | "email" | "password";
type FocusedField = FieldName | null;

const TOP_INSET =
  Platform.OS === "ios" ? 50 : (RNStatusBar.currentHeight ?? 24) + 8;

export default function Signup() {
  const dispatch = useDispatch<AppDispatch>();
  const { height } = useWindowDimensions();
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const lastNameRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const phoneRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const emailRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const passwordRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  // Layout positions (relative to the card) used to lift the focused field
  const cardY = useRef<number>(0);
  const fieldY = useRef<Partial<Record<FieldName, number>>>({});

  const [firstName, setFirstName] = useState<string>("");
  const [lastName, setLastName] = useState<string>("");
  const [phone, setPhone] = useState<string>("");
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [focused, setFocused] = useState<FocusedField>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [keyboardVisible, setKeyboardVisible] = useState<boolean>(false);
  const [viewportHeight, setViewportHeight] = useState<number>(height);

  const heroHeight = Math.max(height * 0.4, 240);
  const canSubmit =
    firstName.trim().length > 0 &&
    lastName.trim().length > 0 &&
    phone.trim().length > 0 &&
    email.trim().length > 0 &&
    password.length > 0 &&
    !loading;

  // Start each visit to this screen with a clean auth error
  useEffect(() => {
    dispatch(clearAuthError());
  }, [dispatch]);

  // Lift the focused field toward the top of the screen.
  // Fields near the top of the card scroll to the card's top edge (title visible);
  // lower fields keep ~120px of context above them.
  const scrollToField = (field: FieldName | null) => {
    const offsetInCard = field ? (fieldY.current[field] ?? 0) : 0;
    scrollRef.current?.scrollTo({
      y: Math.max(
        cardY.current + Math.max(offsetInCard - 120, 0) - TOP_INSET,
        0,
      ),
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

  // Used by ALL fields, also handles moving between fields
  // while the keyboard is already open
  const handleFocus = (field: FieldName) => {
    setFocused(field);
    setTimeout(() => scrollToField(field), 150);
  };

  const handleBlur = () => setFocused(null);

  // Clears the banner as soon as the user starts fixing something
  const withClear =
    (setter: (v: string) => void) =>
    (value: string): void => {
      if (formError) setFormError(null);
      setter(value);
    };

  const validate = (): string | null => {
    if (!EMAIL_RE.test(email.trim())) return "Enter a valid email address.";
    if (password.length < PASSWORD_MIN)
      return `Password must be at least ${PASSWORD_MIN} characters.`;
    if (password.length > PASSWORD_MAX) return "Password is too long.";
    return null;
  };

  const handleSignUp = async (): Promise<void> => {
    if (!canSubmit) return;

    const problem = validate();
    if (problem) {
      setFormError(problem);
      return;
    }

    try {
      setLoading(true);
      setFormError(null);
      Keyboard.dismiss();

      // Backend creates the Customer profile first, then the User login,
      // then sends a verification OTP to the email.
      const result = await dispatch(
        register({
          email,
          password,
          firstName,
          lastName,
          phone,
        }),
      );

      if (register.fulfilled.match(result)) {
        // result.payload.otpSent === false means the account was created but
        // the code failed to send — the OTP screen should offer "Resend".
        router.push({
          pathname: "/verifyotp", // ⚠️ adjust to your OTP route
          params: { email: result.payload.user.email },
        });
      } else {
        setFormError(
          result.payload?.message ??
            result.error?.message ??
            "Registration failed. Please try again.",
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const onCardLayout = (e: LayoutChangeEvent) => {
    cardY.current = e.nativeEvent.layout.y;
  };

  const trackField = (fields: FieldName[]) => (e: LayoutChangeEvent) => {
    const y = e.nativeEvent.layout.y;
    fields.forEach((f) => {
      fieldY.current[f] = y;
    });
  };

  const boxStyle = (field: FieldName) => [
    styles.input,
    focused === field && styles.inputFocused,
  ];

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
        {/* Hero with restaurant image + brand gradient overlay */}
        <View style={[styles.heroWrap, { height: heroHeight }]}>
          <ImageBackground
            source={HERO_IMAGE}
            resizeMode="contain"
            // Add blurRadius={2} here if you want the frosted look back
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
              Create Account
            </AppText>
            <AppText size="caption" className="mt-1 text-center text-gray-500">
              Complete your account. Enjoy the best of meals.
            </AppText>
          </View>

          {/* First name + Last name */}
          <View
            className="mb-4 flex-row gap-3"
            onLayout={trackField(["firstName", "lastName"])}
          >
            <View
              className="h-[52px] flex-1 flex-row items-center rounded-xl px-4"
              style={boxStyle("firstName")}
            >
              <TextInput
                placeholder="First name"
                placeholderTextColor="#9CA3AF"
                value={firstName}
                onChangeText={withClear(setFirstName)}
                autoCapitalize="words"
                autoCorrect={false}
                autoComplete="given-name"
                textContentType="givenName"
                returnKeyType="next"
                blurOnSubmit={false}
                onSubmitEditing={() => lastNameRef.current?.focus()}
                onFocus={() => handleFocus("firstName")}
                onBlur={handleBlur}
                className="flex-1 text-base text-gray-900"
                style={styles.innerInput}
              />
            </View>

            <View
              className="h-[52px] flex-1 flex-row items-center rounded-xl px-4"
              style={boxStyle("lastName")}
            >
              <TextInput
                ref={lastNameRef}
                placeholder="Last name"
                placeholderTextColor="#9CA3AF"
                value={lastName}
                onChangeText={withClear(setLastName)}
                autoCapitalize="words"
                autoCorrect={false}
                autoComplete="family-name"
                textContentType="familyName"
                returnKeyType="next"
                blurOnSubmit={false}
                onSubmitEditing={() => phoneRef.current?.focus()}
                onFocus={() => handleFocus("lastName")}
                onBlur={handleBlur}
                className="flex-1 text-base text-gray-900"
                style={styles.innerInput}
              />
            </View>
          </View>

          {/* Phone */}
          <View
            className="mb-4 h-[52px] flex-row items-center rounded-xl pl-4 pr-2"
            style={boxStyle("phone")}
            onLayout={trackField(["phone"])}
          >
            <TextInput
              ref={phoneRef}
              placeholder="Phone number"
              placeholderTextColor="#9CA3AF"
              value={phone}
              onChangeText={withClear(setPhone)}
              keyboardType="phone-pad"
              autoCorrect={false}
              autoComplete="tel"
              textContentType="telephoneNumber"
              returnKeyType="next"
              blurOnSubmit={false}
              onSubmitEditing={() => emailRef.current?.focus()}
              onFocus={() => handleFocus("phone")}
              onBlur={handleBlur}
              className="flex-1 text-base text-gray-900"
              style={styles.innerInput}
            />
          </View>

          {/* Email */}
          <View
            className="mb-4 h-[52px] flex-row items-center rounded-xl pl-4 pr-2"
            style={boxStyle("email")}
            onLayout={trackField(["email"])}
          >
            <TextInput
              ref={emailRef}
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
            className="mb-2 h-[52px] flex-row items-center rounded-xl pl-4 pr-2"
            style={boxStyle("password")}
            onLayout={trackField(["password"])}
          >
            <TextInput
              ref={passwordRef}
              placeholder={`Password (min ${PASSWORD_MIN} characters)`}
              placeholderTextColor="#9CA3AF"
              value={password}
              onChangeText={withClear(setPassword)}
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="new-password"
              textContentType="newPassword"
              returnKeyType="done"
              onSubmitEditing={handleSignUp}
              onFocus={() => handleFocus("password")}
              onBlur={handleBlur}
              maxLength={PASSWORD_MAX}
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
                color={focused === "password" ? BRAND : "#9CA3AF"}
              />
            </TouchableOpacity>
          </View>

          {/* Error banner (validation + server errors, e.g. email already exists) */}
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

          {/* Sign up */}
          <TouchableOpacity
            onPress={handleSignUp}
            disabled={!canSubmit}
            activeOpacity={0.85}
            className="h-[52px] items-center justify-center rounded-xl"
            style={[styles.button, !canSubmit && styles.buttonDisabled]}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <AppText size="bonney" className="text-base font-bold text-white">
                Create Account
              </AppText>
            )}
          </TouchableOpacity>

          {/* Footer */}
          <View className="mt-3 flex-row items-center justify-center gap-1">
            <AppText size="body" className="text-gray-500">
              Already have an account?
            </AppText>
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => router.replace("/login")}
            >
              <AppText size="label" style={styles.link}>
                Sign In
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

  // Clips the scaled image so it never bleeds outside the hero
  heroWrap: {
    width: "100%",
    overflow: "hidden",
    backgroundColor: BRAND,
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

  title: { color: BRAND },
  link: { color: BRAND },
  errorText: { color: "#DC2626" },

  // Shared field container (every field uses the exact same style)
  input: {
    backgroundColor: "#F9FAFB",
    borderWidth: 1.5,
    borderColor: "#E5E7EB",
  },
  inputFocused: {
    borderColor: BRAND,
    backgroundColor: "#FFFFFF",
  },
  innerInput: {
    paddingVertical: 0,
    includeFontPadding: false,
    height: "100%",
  },

  button: {
    backgroundColor: BRAND,
    shadowColor: BRAND,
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
