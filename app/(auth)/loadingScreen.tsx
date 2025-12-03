

"use client";

import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { useEffect, useRef } from "react";
import {
  Animated,
  Easing,
  StyleSheet,
  View,
  Dimensions,
  Text,
} from "react-native";
import Logo from "../../components/ui/Logo";
import ScreenContainer from "../../components/ui/ScreenContainer";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";

const { height } = Dimensions.get("window");

export default function LoadingScreen() {
  const { user, loading } = useAuth();
  const { theme, isDark } = useTheme();

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const logoScale = useRef(new Animated.Value(0.3)).current;
  const logoFloat = useRef(new Animated.Value(0)).current;
  const logoPulse = useRef(new Animated.Value(1)).current;
  const textFade = useRef(new Animated.Value(0)).current;

  const circle1 = useRef(new Animated.Value(0)).current;
  const circle2 = useRef(new Animated.Value(0)).current;
  const circle3 = useRef(new Animated.Value(0)).current;

  const particles = useRef(
    Array.from({ length: 6 }, () => ({
      opacity: new Animated.Value(0),
      scale: new Animated.Value(0.5),
    }))
  ).current;

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 1000,
      useNativeDriver: true,
    }).start();

    Animated.sequence([
      Animated.spring(logoScale, {
        toValue: 1,
        tension: 40,
        friction: 7,
        useNativeDriver: true,
      }),
    ]).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(logoFloat, {
          toValue: 1,
          duration: 2500,
          easing: Easing.bezier(0.4, 0, 0.6, 1),
          useNativeDriver: true,
        }),
        Animated.timing(logoFloat, {
          toValue: 0,
          duration: 2500,
          easing: Easing.bezier(0.4, 0, 0.6, 1),
          useNativeDriver: true,
        }),
      ])
    ).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(logoPulse, {
          toValue: 1.05,
          duration: 2000,
          easing: Easing.bezier(0.4, 0, 0.6, 1),
          useNativeDriver: true,
        }),
        Animated.timing(logoPulse, {
          toValue: 1,
          duration: 2000,
          easing: Easing.bezier(0.4, 0, 0.6, 1),
          useNativeDriver: true,
        }),
      ])
    ).start();

    Animated.sequence([
      Animated.delay(400),
      Animated.timing(textFade, {
        toValue: 1,
        duration: 1000,
        easing: Easing.bezier(0.4, 0, 0.2, 1),
        useNativeDriver: true,
      }),
    ]).start();

    const animateCircle = (circle: Animated.Value, delay: number) => {
      setTimeout(() => {
        Animated.loop(
          Animated.sequence([
            Animated.timing(circle, {
              toValue: 1,
              duration: 4000,
              easing: Easing.bezier(0.4, 0, 0.6, 1),
              useNativeDriver: true,
            }),
            Animated.timing(circle, {
              toValue: 0,
              duration: 4000,
              easing: Easing.bezier(0.4, 0, 0.6, 1),
              useNativeDriver: true,
            }),
          ])
        ).start();
      }, delay);
    };

    animateCircle(circle1, 0);
    animateCircle(circle2, 1300);
    animateCircle(circle3, 2600);

    particles.forEach((particle, index) => {
      const delay = index * 300;
      setTimeout(() => {
        Animated.loop(
          Animated.sequence([
            Animated.parallel([
              Animated.timing(particle.opacity, {
                toValue: 0.4 + Math.random() * 0.3,
                duration: 2000,
                easing: Easing.bezier(0.4, 0, 0.6, 1),
                useNativeDriver: true,
              }),
              Animated.timing(particle.scale, {
                toValue: 1 + Math.random() * 0.5,
                duration: 2000,
                easing: Easing.bezier(0.4, 0, 0.6, 1),
                useNativeDriver: true,
              }),
            ]),
            Animated.parallel([
              Animated.timing(particle.opacity, {
                toValue: 0.2,
                duration: 2000,
                easing: Easing.bezier(0.4, 0, 0.6, 1),
                useNativeDriver: true,
              }),
              Animated.timing(particle.scale, {
                toValue: 0.5,
                duration: 2000,
                easing: Easing.bezier(0.4, 0, 0.6, 1),
                useNativeDriver: true,
              }),
            ]),
          ])
        ).start();
      }, delay);
    });

    const timer = setTimeout(() => {
      if (!loading) {
        if (user) {
          router.replace("/(tabs)/homeScreen");
        } else {
          router.replace("/(auth)/startScreen");
        }
      }
    }, 3000);

    return () => clearTimeout(timer);
  }, [
    user,
    loading,
    fadeAnim,
    logoScale,
    logoFloat,
    logoPulse,
    textFade,
    circle1,
    circle2,
    circle3,
    particles,
  ]);

  const getCircleTransform = (anim: Animated.Value) => {
    return {
      scale: anim.interpolate({
        inputRange: [0, 1],
        outputRange: [0.8, 1.2],
      }),
      opacity: anim.interpolate({
        inputRange: [0, 0.5, 1],
        outputRange: [0.15, 0.3, 0.15],
      }),
    };
  };

  const getLogoFloatY = () => {
    return logoFloat.interpolate({
      inputRange: [0, 1],
      outputRange: [0, -12],
    });
  };

  return (
    <ScreenContainer
      backgroundColor={theme.background}
      statusBarStyle={theme.statusBar}
      hideStatusBar={true}
    >
      <Animated.View style={[styles.container, { opacity: fadeAnim }]}>
        {}
        <LinearGradient
          colors={
            isDark
              ? [theme.background, "#1a1f35", theme.background]
              : [theme.background, "#f0f4f8", theme.background]
          }
          locations={[0, 0.5, 1]}
          style={styles.backgroundGradient}
        />

        {}
        <Animated.View
          style={[
            styles.floatingCircle,
            {
              width: 300,
              height: 300,
              top: -100,
              right: -80,
              backgroundColor: isDark ? "#3498db15" : "#3498db20",
              transform: [{ scale: getCircleTransform(circle1).scale }],
              opacity: getCircleTransform(circle1).opacity,
            },
          ]}
        />
        <Animated.View
          style={[
            styles.floatingCircle,
            {
              width: 250,
              height: 250,
              bottom: -50,
              left: -60,
              backgroundColor: isDark ? "#2ecc7115" : "#2ecc7120",
              transform: [{ scale: getCircleTransform(circle2).scale }],
              opacity: getCircleTransform(circle2).opacity,
            },
          ]}
        />
        <Animated.View
          style={[
            styles.floatingCircle,
            {
              width: 200,
              height: 200,
              top: height / 2 - 100,
              left: -70,
              backgroundColor: isDark ? "#9b59b615" : "#9b59b620",
              transform: [{ scale: getCircleTransform(circle3).scale }],
              opacity: getCircleTransform(circle3).opacity,
            },
          ]}
        />

        {}
        {particles.map((particle, index) => (
          <Animated.View
            key={`particle-${index}`}
            style={[
              styles.lightParticle,
              {
                top: `${15 + index * 12}%`,
                left: `${20 + index * 10}%`,
                opacity: particle.opacity,
                transform: [{ scale: particle.scale }],
                backgroundColor: isDark ? "#ffffff" : "#3498db",
              },
            ]}
          />
        ))}

        {}
        <View style={styles.content}>
          {}
          <Animated.View
            style={[
              styles.logoContainer,
              {
                transform: [
                  { scale: Animated.multiply(logoScale, logoPulse) },
                  { translateY: getLogoFloatY() },
                ],
              },
            ]}
          >
            <Logo
              variant="icon"
              color={isDark ? "white" : "black"}
              size="large"
            />
          </Animated.View>

          {}
          <Animated.View style={[styles.textContainer, { opacity: textFade }]}>
            <Text style={[styles.mainText, { color: theme.text }]}>
              GenTracker
            </Text>
            <Text style={[styles.tagline, { color: theme.textSecondary }]}>
              Sua vida financeira sob controle
            </Text>
            <Text style={[styles.quote, { color: theme.primary }]}>
              &ldquo;Inteligência financeira começa aqui&rdquo;
            </Text>
          </Animated.View>

          {}
          <View style={styles.loadingIndicator}>
            {[0, 1, 2].map((index) => (
              <Animated.View
                key={`dot-${index}`}
                style={[
                  styles.loadingDot,
                  {
                    backgroundColor: theme.primary,
                    opacity: circle1.interpolate({
                      inputRange: [0, 1],
                      outputRange:
                        index === 0
                          ? [0.3, 1]
                          : index === 1
                          ? [1, 0.3]
                          : [0.3, 1],
                    }),
                  },
                ]}
              />
            ))}
          </View>
        </View>
      </Animated.View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    overflow: "hidden",
  },
  backgroundGradient: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
  floatingCircle: {
    position: "absolute",
    borderRadius: 9999,
  },
  lightParticle: {
    position: "absolute",
    width: 4,
    height: 4,
    borderRadius: 2,
  },
  content: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 30,
  },
  logoContainer: {
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 40,
  },
  logoWrapper: {
    width: 120,
    height: 120,
    borderRadius: 60,
    overflow: "hidden",
    shadowColor: "#3498db",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 12,
  },
  logoCircle: {
    width: "100%",
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
  },
  logoRing: {
    position: "absolute",
    width: 160,
    height: 160,
    borderRadius: 80,
    borderWidth: 2,
  },
  textContainer: {
    alignItems: "center",
    marginBottom: 50,
    width: "100%",
    paddingHorizontal: 20,
  },
  mainText: {
    fontSize: 36,
    fontWeight: "800",
    letterSpacing: 1,
    marginBottom: 8,
  },
  tagline: {
    fontSize: 16,
    fontWeight: "500",
    letterSpacing: 0.5,
    marginBottom: 16,
    textAlign: "center",
  },
  quote: {
    fontSize: 13,
    fontWeight: "600",
    fontStyle: "italic",
    letterSpacing: 0.2,
    textAlign: "center",
    maxWidth: "85%",
    lineHeight: 18,
  },
  loadingIndicator: {
    flexDirection: "row",
    gap: 8,
    marginTop: 20,
  },
  loadingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
});
