import AppText from "@/constants/apptext";
// ⚠️ Adjust these import paths to match your project.
import type { AppDispatch, RootState } from "@/store";
import {
  clearAuthError,
  clearPendingVerification,
  logoutUser,
  resendOTP,
  verifyOTP,
} from "@/store/slices/authSlice";
import { LinearGradient } from "expo-linear-gradient";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  ImageBackground,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  StatusBar as RNStatusBar,
  ScrollView,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from "react-native";
import { useDispatch, useSelector } from "react-redux";

const BRAND = "#F05A28";
const CARD_OVERLAP = 40;

// ⚠️ Must match the length of the code your backend generates (utils/otp.js).
const OTP_LENGTH = 6;
const RESEND_SECONDS = 30;
const PURPOSE = "customer_email_verification" as const;

const HERO_IMAGE = require("@/assets/images/real_signup.png");

const HERO_GRADIENT = [
  "rgba(240, 90, 40, 0.25)",
  "rgba(240, 90, 40, 0.25)",
  "rgba(240, 90, 40, 0.95)",
] as const;

const TOP_INSET =
  Platform.OS === "ios" ? 50 : (RNStatusBar.currentHeight ?? 24) + 8;

export default function VerifyOtp() {
  const dispatch = useDispatch<AppDispatch>();
  const { height } = useWindowDimensions();
  const params = useLocalSearchParams<{ email?: string | string[] }>();
  const { pendingEmail, user, otpSent, isAuthenticated } = useSelector(
    (state: RootState) => state.auth,
  );

  const paramEmail = Array.isArray(params.email)
    ? params.email[0]
    : params.email;
  const email = (paramEmail || pendingEmail || user?.email || "")
    .trim()
    .toLowerCase();

  const inputRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const didInit = useRef(false);

  const [code, setCode] = useState<string>("");
  const [focused, setFocused] = useState<boolean>(false);
  const [verifying, setVerifying] = useState<boolean>(false);
  const [sending, setSending] = useState<boolean>(false);
  const [cooldown, setCooldown] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);

  const heroHeight = Math.max(height * 0.3, 200);
  const canVerify = code.length === OTP_LENGTH && !verifying;

  // Open the keyboard once the screen has finished its transition.
  // (autoFocus fires too early on Android while the screen is still animating in.)
  useFocusEffect(
    useCallback(() => {
      const t = setTimeout(() => inputRef.current?.focus(), 400);
      return () => clearTimeout(t);
    }, []),
  );

  /* ── Send / resend ─────────────────────────────────────────────── */

  const sendCode = async (): Promise<void> => {
    if (!email || sending) return;
    try {
      setSending(true);
      setError(null);
      const result = await dispatch(resendOTP({ email, purpose: PURPOSE }));
      if (resendOTP.fulfilled.match(result)) {
        setCode("");
        setCooldown(RESEND_SECONDS);
        inputRef.current?.focus();
      } else {
        setError(
          result.payload?.message ??
            "We couldn't send the code. Please try again.",
        );
      }
    } finally {
      setSending(false);
    }
  };

  // On first render:
  //  - coming from registration with the code already sent → just start the timer
  //  - code NOT sent (OTP failed at register, or a pending user logged in, which
  //    never triggers an OTP) → request one automatically
  useEffect(() => {
    if (didInit.current) return;
    didInit.current = true;
    dispatch(clearAuthError());

    if (!email) {
      setError("We couldn't find your email. Please start over.");
      return;
    }
    if (otpSent) {
      setCooldown(RESEND_SECONDS);
    } else {
      sendCode();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Resend countdown
  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  /* ── Verify ────────────────────────────────────────────────────── */

  const handleVerify = async (value: string = code): Promise<void> => {
    if (value.length !== OTP_LENGTH || verifying || !email) return;
    try {
      setVerifying(true);
      setError(null);
      Keyboard.dismiss();

      const result = await dispatch(
        verifyOTP({ email, otp: value, purpose: PURPOSE }),
      );

      if (verifyOTP.fulfilled.match(result)) {
        // Signed in. The root layout sees the verified, authenticated user
        // and moves them to the home screen — no navigation needed here.
        return;
      }

      setError(
        result.payload?.message ?? "Invalid or expired code. Please try again.",
      );
      setCode("");
      setTimeout(() => inputRef.current?.focus(), 100);
    } finally {
      setVerifying(false);
    }
  };

  const handleChange = (text: string) => {
    const digits = text.replace(/\D/g, "").slice(0, OTP_LENGTH);
    setCode(digits);
    if (error) setError(null);
    if (digits.length === OTP_LENGTH) handleVerify(digits);
  };

  /* ── Start over ────────────────────────────────────────────────── */

  const handleStartOver = async (): Promise<void> => {
    dispatch(clearPendingVerification());
    if (isAuthenticated) {
      // Signed-in but unverified (e.g. logged in before verifying):
      // sign out; the root layout then sends them to the login screen.
      await dispatch(logoutUser());
    } else {
      router.replace("/signup");
    }
  };

  /* ── UI ────────────────────────────────────────────────────────── */

  const activeIndex = Math.min(code.length, OTP_LENGTH - 1);

  return (
    <KeyboardAvoidingView style={styles.root} behavior="padding">
      <StatusBar style="light" />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        bounces={false}
        overScrollMode="never"
        showsVerticalScrollIndicator={false}
      >
        {/* Hero */}
        <View style={[styles.heroWrap, { height: heroHeight }]}>
          <ImageBackground
            source={HERO_IMAGE}
            resizeMode="contain"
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
        <View className="px-6 pb-8 pt-8" style={styles.card}>
          <View className="mb-7 items-center">
            <AppText size="header" style={styles.title}>
              Verify Your Email
            </AppText>
            <AppText size="caption" className="mt-1 text-center text-gray-500">
              Enter the {OTP_LENGTH}-digit code we sent to
            </AppText>
            <AppText
              size="label"
              className="mt-0.5 text-center text-gray-900"
              numberOfLines={1}
            >
              {email || "your email"}
            </AppText>
          </View>

          {/* Code boxes. A transparent TextInput sits on top of them, so tapping
              the boxes taps the real input and the keyboard always opens. */}
          <View className="mb-4">
            <View className="flex-row justify-between">
              {Array.from({ length: OTP_LENGTH }).map((_, i) => {
                const char = code[i] ?? "";
                const isActive = focused && i === activeIndex && !verifying;
                return (
                  <View
                    key={i}
                    className="h-[56px] items-center justify-center rounded-xl"
                    style={[
                      styles.box,
                      { width: `${100 / OTP_LENGTH - 3}%` },
                      (isActive || char !== "") && styles.boxActive,
                      !!error && styles.boxError,
                    ]}
                  >
                    <AppText size="header" className="text-gray-900">
                      {char}
                    </AppText>
                  </View>
                );
              })}
            </View>

            <TextInput
              ref={inputRef}
              value={code}
              onChangeText={handleChange}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              keyboardType="number-pad"
              maxLength={OTP_LENGTH}
              autoComplete="sms-otp"
              textContentType="oneTimeCode"
              caretHidden
              editable={!verifying}
              selectionColor="transparent"
              underlineColorAndroid="transparent"
              style={styles.overlayInput}
            />
          </View>

          {/* Error / status line */}
          <View className="mb-3 min-h-[20px]">
            {error ? (
              <AppText
                size="caption"
                className="text-center"
                style={styles.errorText}
                accessibilityLiveRegion="polite"
              >
                {error}
              </AppText>
            ) : null}
          </View>

          {/* Verify */}
          <TouchableOpacity
            onPress={() => handleVerify()}
            disabled={!canVerify}
            activeOpacity={0.85}
            className="h-[52px] items-center justify-center rounded-xl"
            style={[styles.button, !canVerify && styles.buttonDisabled]}
          >
            {verifying ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <AppText size="bonney" className="text-base font-bold text-white">
                Verify
              </AppText>
            )}
          </TouchableOpacity>

          {/* Resend */}
          <View className="mt-4 flex-row items-center justify-center gap-1">
            <AppText size="body" className="text-gray-500">
              Didn't get the code?
            </AppText>
            {sending ? (
              <ActivityIndicator size="small" color={BRAND} />
            ) : cooldown > 0 ? (
              <AppText size="label" className="text-gray-400">
                Resend in {cooldown}s
              </AppText>
            ) : (
              <TouchableOpacity activeOpacity={0.7} onPress={sendCode}>
                <AppText size="label" style={styles.link}>
                  Resend code
                </AppText>
              </TouchableOpacity>
            )}
          </View>

          {/* Start over */}
          <View className="mt-3 flex-row items-center justify-center gap-1">
            <AppText size="body" className="text-gray-500">
              Wrong email?
            </AppText>
            <TouchableOpacity activeOpacity={0.7} onPress={handleStartOver}>
              <AppText size="label" style={styles.link}>
                Start over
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

  box: {
    backgroundColor: "#F9FAFB",
    borderWidth: 1.5,
    borderColor: "#E5E7EB",
  },
  boxActive: {
    borderColor: BRAND,
    backgroundColor: "#FFFFFF",
  },
  boxError: {
    borderColor: "#DC2626",
  },

  // Real input stretched over the boxes; it receives the taps, typing and
  // SMS autofill while the boxes above draw the digits
  overlayInput: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    // Fully invisible, but still a real, full-size input: it keeps receiving
    // taps and typing, and its own text can never show through the boxes.
    opacity: 0,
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
