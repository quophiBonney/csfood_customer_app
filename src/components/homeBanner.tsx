import AppText from "@/constants/apptext";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import {
  Image,
  StyleSheet,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from "react-native";
const BANNER_IMAGE = require("@/assets/images/real_signup.png");

const DESIGN_WIDTH = 1690; // reference width the design was measured against
const ASPECT_RATIO = 1690 / 700;

const PALETTE = {
  gradientStart: "#D50F0F",
  gradientMid: "#F0270A",
  gradientEnd: "#FF4D0A",
  yellow: "#FFE600",
  pill: "#FFD60A",
  dark: "#1F1F26",
  white: "#FFFFFF",
  ghost: "rgba(255, 190, 160, 0.55)",
};

type HomeBannerProps = {
  onOrderPress?: () => void;
};

export default function HomeBanner({ onOrderPress }: HomeBannerProps) {
  const { width: screenWidth } = useWindowDimensions();

  const width = screenWidth - 32;
  const imageWidth = 160;
  const imageHeight = 150;
  const height = 155;
  const s = width / DESIGN_WIDTH; // global scale factor

  return (
    <View style={[styles.shadowWrap, { marginHorizontal: 16 }]}>
      <View
        style={{
          width,
          height,
          borderRadius: height * 0.14,
          overflow: "hidden",
        }}
      >
        {/* Background gradient */}
        <LinearGradient
          colors={[
            PALETTE.gradientStart,
            PALETTE.gradientMid,
            PALETTE.gradientEnd,
          ]}
          start={{ x: 0, y: 0.2 }}
          end={{ x: 1, y: 0.9 }}
          style={StyleSheet.absoluteFill}
        />

        {/* Ghost cloche icons */}
        <MaterialCommunityIcons
          name="room-service-outline"
          size={110 * s}
          color={PALETTE.ghost}
          style={{
            position: "absolute",
            left: width * 0.49,
            top: height * 0.06,
          }}
        />
        <MaterialCommunityIcons
          name="room-service-outline"
          size={95 * s}
          color={PALETTE.ghost}
          style={{
            position: "absolute",
            left: width * 0.42,
            top: height * 0.72,
          }}
        />

        {/* Sparkle strokes beside the headline */}
        <Sparkle s={s} left={width * 0.5} top={height * 0.4} rotate="35deg" />
        <Sparkle s={s} left={width * 0.545} top={height * 0.5} rotate="75deg" />
        <Sparkle s={s} left={width * 0.53} top={height * 0.6} rotate="100deg" />

        {/* Sparkle strokes above burger */}
        <Sparkle s={s} left={width * 0.7} top={height * 0.1} rotate="-20deg" />
        <Sparkle s={s} left={width * 0.73} top={height * 0.14} rotate="20deg" />

        {/* Burger + cola image */}
        <Image
          source={BANNER_IMAGE}
          resizeMode="cover"
          style={{
            position: "absolute",
            right: -width * 0.01,
            bottom: 0,
            width: imageWidth,
            height: imageHeight,
          }}
        />

        {/* Left content */}
        <View className="gap-2 p-4">
          {/* <View className="gap-0 m-0 p-0">
            <AppText
              size="title"
              style={[
                styles.headline,
                {
                  color: PALETTE.white,
                },
              ]}
            >
              Gonna Be A
            </AppText>
            <AppText
              size="title"
              style={[
                styles.headline,
                {
                  color: PALETTE.yellow,
                  fontStyle: "italic",
                },
              ]}
            >
              Good Day
            </AppText>
          </View> */}

          {/* Swoosh underline */}
          <View
            style={{
              width: 340 * s * 1.0 + 0,
              height: 26 * s,
              borderBottomWidth: 6 * s,
              borderBottomColor: PALETTE.yellow,
              borderBottomLeftRadius: 200 * s,
              borderBottomRightRadius: 200 * s,
              marginLeft: 70 * s,
              marginTop: 4 * s,
              marginBottom: 14 * s,
              width: 640 * s,
              transform: [{ rotate: "-1.5deg" }],
            }}
          />

          {/* Offer row */}
          <View
            className="flex flex-col gap-1 mt-3"
            style={{
              marginBottom: 22 * s,
              marginLeft: -20 * s,
            }}
          >
            <AppText
              size="body2"
              className=""
              numberOfLines={3}
              style={{
                color: PALETTE.white,

                lineHeight: 14,
              }}
            >
              Free delivery, low fee
            </AppText>
            <AppText
              size="body2"
              className=""
              numberOfLines={3}
              style={{
                color: PALETTE.white,

                lineHeight: 14,
              }}
            >
              & 10% cashback, pickup
            </AppText>
          </View>

          {/* CTA */}
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={onOrderPress}
            className="bg-white rounded-3xl p-2 items-center w-32 mt-4"
          >
            <AppText
              size="label"
              style={{
                color: PALETTE.dark,
              }}
            >
              Order Now
            </AppText>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

function Sparkle({
  s,
  left,
  top,
  rotate,
}: {
  s: number;
  left: number;
  top: number;
  rotate: string;
}) {
  return (
    <View
      style={{
        position: "absolute",
        left,
        top,
        width: 60 * s,
        height: 10 * s,
        borderRadius: 5 * s,
        backgroundColor: PALETTE.yellow,
        transform: [{ rotate }],
      }}
    />
  );
}

const styles = StyleSheet.create({
  shadowWrap: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 10,
  },
  headline: {
    letterSpacing: -0.5,
    textShadowColor: "rgba(0,0,0,0.2)",
    textShadowOffset: { width: 0, height: 3 },
    textShadowRadius: 4,
  },
});
