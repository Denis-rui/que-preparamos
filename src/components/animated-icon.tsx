import { Image } from "expo-image";
import * as SplashScreen from "expo-splash-screen";
import { useEffect, useState } from "react";
import { Dimensions, StyleSheet, useWindowDimensions, View } from "react-native";
import Animated, {
  Easing,
  Keyframe,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

const INITIAL_SCALE_FACTOR = Dimensions.get("screen").height / 90;
const DURATION = 600;
const SPLASH_NATIVE_LOGO_SIZE = 184;
const SPLASH_GROWTH_DURATION = 240;
const SPLASH_FADE_DELAY = 520;
const SPLASH_FADE_DURATION = 280;

export function AnimatedSplashOverlay({ ready }: { ready: boolean }) {
  const { width, height } = useWindowDimensions();
  const [visible, setVisible] = useState(true);
  const [laidOut, setLaidOut] = useState(false);
  const growth = useSharedValue(0);
  const opacity = useSharedValue(1);

  const logoSize = Math.min(width * 0.8, height * 0.55, 384);
  const initialScale = Math.min(1, SPLASH_NATIVE_LOGO_SIZE / logoSize);
  const logoMotion = useAnimatedStyle(() => ({
    transform: [{ scale: initialScale + (1 - initialScale) * growth.get() }],
  }));
  const overlayMotion = useAnimatedStyle(() => ({ opacity: opacity.get() }));

  useEffect(() => {
    if (!laidOut || !ready) return;

    SplashScreen.hide();
    growth.set(
      withTiming(1, {
        duration: SPLASH_GROWTH_DURATION,
        easing: Easing.out(Easing.quad),
      }),
    );
    opacity.set(
      withDelay(
        SPLASH_FADE_DELAY,
        withTiming(
          0,
          { duration: SPLASH_FADE_DURATION, easing: Easing.out(Easing.quad) },
          (finished) => {
            "worklet";
            if (finished) scheduleOnRN(setVisible, false);
          },
        ),
      ),
    );
  }, [growth, laidOut, opacity, ready]);

  if (!visible) return null;

  return (
    <Animated.View
      onLayout={() => setLaidOut(true)}
      style={[styles.splashOverlay, overlayMotion]}
    >
      <Animated.View style={logoMotion}>
        <Image
          style={{ width: logoSize, height: logoSize }}
          source={require("@/assets/images/quePreparamos-logo-splash.png")}
          contentFit="contain"
        />
      </Animated.View>
    </Animated.View>
  );
}

const keyframe = new Keyframe({
  0: {
    transform: [{ scale: INITIAL_SCALE_FACTOR }],
  },
  100: {
    transform: [{ scale: 1 }],
    easing: Easing.elastic(0.7),
  },
});

const logoKeyframe = new Keyframe({
  0: {
    transform: [{ scale: 1.3 }],
    opacity: 0,
  },
  40: {
    transform: [{ scale: 1.3 }],
    opacity: 0,
    easing: Easing.elastic(0.7),
  },
  100: {
    opacity: 1,
    transform: [{ scale: 1 }],
    easing: Easing.elastic(0.7),
  },
});

const glowKeyframe = new Keyframe({
  0: {
    transform: [{ rotateZ: "0deg" }],
  },
  100: {
    transform: [{ rotateZ: "7200deg" }],
  },
});

export function AnimatedIcon() {
  return (
    <View style={styles.iconContainer}>
      <Animated.View
        entering={glowKeyframe.duration(60 * 1000 * 4)}
        style={styles.glow}
      >
        <Image
          style={styles.glow}
          source={require("@/assets/images/logo-glow.png")}
        />
      </Animated.View>

      <Animated.View
        entering={keyframe.duration(DURATION)}
        style={styles.background}
      />
      <Animated.View
        style={styles.imageContainer}
        entering={logoKeyframe.duration(DURATION)}
      >
        <Image
          style={styles.image}
          source={require("@/assets/images/expo-logo.png")}
        />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  imageContainer: {
    justifyContent: "center",
    alignItems: "center",
  },
  glow: {
    width: 201,
    height: 201,
    position: "absolute",
  },
  iconContainer: {
    justifyContent: "center",
    alignItems: "center",
    width: 128,
    height: 128,
    zIndex: 100,
  },
  image: {
    width: 76,
    height: 71,
  },

  background: {
    borderRadius: 40,
    experimental_backgroundImage: `linear-gradient(180deg, #3C9FFE, #0274DF)`,
    width: 128,
    height: 128,
    position: "absolute",
  },
  splashOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "#FCF9EE",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 1000,
  },
});
