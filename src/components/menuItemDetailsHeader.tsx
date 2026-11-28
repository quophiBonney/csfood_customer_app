import AppText from "@/constants/apptext";
import { COLORS } from "@/constants/colors";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useEffect, useRef, useState } from "react";
import {
  ImageBackground,
  Keyboard,
  KeyboardAvoidingView,
  LayoutChangeEvent,
  Platform,
  StatusBar as RNStatusBar,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
  useWindowDimensions,
} from "react-native";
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

type FocusedField = "email" | "password" | null;

const TOP_INSET =
  Platform.OS === "ios" ? 50 : (RNStatusBar.currentHeight ?? 24) + 8;

export default function MenuItemDetailsHeader() {
  const router = useRouter();
  const { height } = useWindowDimensions();
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const passwordRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const cardY = useRef<number>(0);

  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [focused, setFocused] = useState<FocusedField>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [keyboardVisible, setKeyboardVisible] = useState<boolean>(false);
  const [viewportHeight, setViewportHeight] = useState<number>(height);

  const heroHeight = Math.max(height * 0.4, 330);
  const canSubmit = email.trim().length > 0 && password.length > 0 && !loading;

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

  const handleSignIn = async (): Promise<void> => {
    if (!canSubmit) return;
    try {
      setLoading(true);
      Keyboard.dismiss();
      router.push("/(tabs)");
      // TODO: call your login API / dispatch your login thunk here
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
            keyboardVisible && { minHeight: viewportHeight },
          ]}
        >
          <View>
            <AppText size="header">Header</AppText>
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
