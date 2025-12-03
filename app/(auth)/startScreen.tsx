

import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import Button from "../../components/ui/Button";
import Logo from "../../components/ui/Logo";
import ScreenContainer from "../../components/ui/ScreenContainer";
import { useTheme } from "../../context/ThemeContext";

export default function StartScreen() {
  const { theme, isDark } = useTheme();

  const handleLogin = () => {
    router.push("/(auth)/loginScreen");
  };

  const handleRegister = () => {
    router.push("/(auth)/signupScreen");
  };

  return (
    <ScreenContainer
      backgroundColor={theme.background}
      statusBarStyle={theme.statusBar}
      edges={["top", "right", "left"]}
      hideStatusBar={true}
    >
      {}
      <View
        style={[styles.backgroundFill, { backgroundColor: theme.background }]}
      />

      {}
      <LinearGradient
        colors={
          isDark
            ? [theme.background, theme.primary + "20", theme.background]
            : [theme.background, theme.primaryLight, theme.background]
        }
        style={styles.gradientBackground}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      />

      <View style={styles.content}>
        {}
        <View style={styles.logoSection}>
          {}
          <View
            style={[
              styles.decorativeCircle,
              styles.circle1,
              { backgroundColor: theme.primary + "15" },
            ]}
          />
          <View
            style={[
              styles.decorativeCircle,
              styles.circle2,
              { backgroundColor: theme.success + "10" },
            ]}
          />

          <View style={styles.logoContainer}>
            <Logo size="large" color={isDark ? "white" : "black"} />

            {}
            <Text style={[styles.tagline, { color: theme.textSecondary }]}>
              Controle inteligente de gastos
            </Text>

            {}
            <View style={styles.featuresContainer}>
              <View style={styles.feature}>
                <View
                  style={[
                    styles.featureIcon,
                    { backgroundColor: theme.primaryLight },
                  ]}
                >
                  <Ionicons
                    name="qr-code-outline"
                    size={24}
                    color={theme.primary}
                  />
                </View>
                <Text style={[styles.featureText, { color: theme.text }]}>
                  Escanear
                </Text>
              </View>

              <View style={styles.feature}>
                <View
                  style={[
                    styles.featureIcon,
                    { backgroundColor: theme.successLight },
                  ]}
                >
                  <Ionicons
                    name="stats-chart-outline"
                    size={24}
                    color={theme.success}
                  />
                </View>
                <Text style={[styles.featureText, { color: theme.text }]}>
                  Acompanhar
                </Text>
              </View>

              <View style={styles.feature}>
                <View
                  style={[
                    styles.featureIcon,
                    { backgroundColor: theme.warningLight },
                  ]}
                >
                  <Ionicons
                    name="list-outline"
                    size={24}
                    color={theme.warning}
                  />
                </View>
                <Text style={[styles.featureText, { color: theme.text }]}>
                  Organizar
                </Text>
              </View>
            </View>
          </View>
        </View>

        {}
        <View style={styles.buttonsContainer}>
          <Button
            title="Entrar na minha conta"
            onPress={handleLogin}
            variant="primary"
          />
          <Button
            title="Criar uma conta grátis"
            onPress={handleRegister}
            variant="secondary"
          />

          {}
          <Text style={[styles.footerText, { color: theme.textSecondary }]}>
            Ao continuar, você concorda com nossos{"\n"}Termos de Uso e Política
            de Privacidade
          </Text>
        </View>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  backgroundFill: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  gradientBackground: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
  content: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 30,
    gap: 60,
  },
  logoSection: {
    alignItems: "center",
    position: "relative",
  },
  decorativeCircle: {
    position: "absolute",
    borderRadius: 9999,
    opacity: 0.5,
  },
  circle1: {
    width: 300,
    height: 300,
    top: -50,
    right: -100,
  },
  circle2: {
    width: 200,
    height: 200,
    bottom: 50,
    left: -50,
  },
  logoContainer: {
    alignItems: "center",
    zIndex: 10,
  },
  tagline: {
    fontSize: 16,
    fontWeight: "500",
    marginTop: 16,
    textAlign: "center",
    letterSpacing: 0.5,
  },
  featuresContainer: {
    marginTop: 40,
    flexDirection: "row",
    justifyContent: "center",
    width: "100%",
    maxWidth: 500,
    gap: 40,
    paddingHorizontal: 10,
  },
  feature: {
    alignItems: "center",
    gap: 12,
  },
  featureIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  featureText: {
    fontSize: 13,
    fontWeight: "600",
    textAlign: "center",
  },
  buttonsContainer: {
    gap: 16,
    alignItems: "center",
    width: "100%",
    maxWidth: 500,
    alignSelf: "center",
  },
  footerText: {
    fontSize: 12,
    textAlign: "center",
    marginTop: 8,
    lineHeight: 18,
  },
});
