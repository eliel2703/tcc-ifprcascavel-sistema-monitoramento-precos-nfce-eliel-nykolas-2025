

import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import Constants from "expo-constants";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import Logo from "../components/ui/Logo";
import ScreenContainer from "../components/ui/ScreenContainer";
import { useTheme } from "../context/ThemeContext";

export default function AboutScreen() {
  const router = useRouter();
  const { theme, isDark } = useTheme();

  const appVersion = Constants.expoConfig?.version;

  return (
    <ScreenContainer
      statusBarStyle={theme.statusBar}
      backgroundColor={theme.background}
      hideStatusBar={true}
    >
      <View style={styles.container}>
        {}
        <View
          style={[
            styles.header,
            {
              backgroundColor: theme.backgroundSecondary,
              borderBottomColor: theme.border,
            },
          ]}
        >
          <TouchableOpacity
            style={[
              styles.backButton,
              { backgroundColor: theme.backgroundTertiary },
            ]}
            onPress={() => router.back()}
          >
            <Ionicons name="arrow-back" size={24} color={theme.text} />
          </TouchableOpacity>
          <Text style={[styles.title, { color: theme.text }]}>Sobre o App</Text>
          <View style={{ width: 40 }} />
        </View>

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          {}
          <View
            style={[
              styles.appCard,
              { backgroundColor: theme.backgroundSecondary },
            ]}
          >
            <Logo
              variant="logo"
              color={isDark ? "white" : "black"}
              size="large"
            />
            <Text style={[styles.appTagline, { color: theme.textSecondary }]}>
              Seu gerenciador inteligente de compras
            </Text>
            <View
              style={[
                styles.versionBadge,
                { backgroundColor: theme.primaryLight },
              ]}
            >
              <Text style={[styles.versionText, { color: theme.primary }]}>
                Versão {appVersion}
              </Text>
            </View>
          </View>

          {}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              Sobre o Aplicativo
            </Text>
            <View
              style={[
                styles.infoCard,
                { backgroundColor: theme.backgroundSecondary },
              ]}
            >
              <Text style={[styles.infoText, { color: theme.textSecondary }]}>
                O GenTracker é um aplicativo desenvolvido para facilitar o
                gerenciamento de suas compras. Com ele, você pode:
              </Text>
              <View style={styles.featuresList}>
                <View style={styles.featureItem}>
                  <Ionicons
                    name="checkmark-circle"
                    size={20}
                    color={theme.success}
                  />
                  <Text style={[styles.featureText, { color: theme.text }]}>
                    Escanear notas fiscais automaticamente
                  </Text>
                </View>
                <View style={styles.featureItem}>
                  <Ionicons
                    name="checkmark-circle"
                    size={20}
                    color={theme.success}
                  />
                  <Text style={[styles.featureText, { color: theme.text }]}>
                    Criar e gerenciar listas de compras
                  </Text>
                </View>
                <View style={styles.featureItem}>
                  <Ionicons
                    name="checkmark-circle"
                    size={20}
                    color={theme.success}
                  />
                  <Text style={[styles.featureText, { color: theme.text }]}>
                    Acompanhar histórico de gastos
                  </Text>
                </View>
                <View style={styles.featureItem}>
                  <Ionicons
                    name="checkmark-circle"
                    size={20}
                    color={theme.success}
                  />
                  <Text style={[styles.featureText, { color: theme.text }]}>
                    Definir e monitorar orçamento mensal
                  </Text>
                </View>
              </View>
            </View>
          </View>

          {}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              Desenvolvedor
            </Text>
            <View
              style={[
                styles.infoCard,
                { backgroundColor: theme.backgroundSecondary },
              ]}
            >
              <View style={styles.developerInfo}>
                <Ionicons name="code-slash" size={24} color={theme.primary} />
                <View style={styles.developerText}>
                  <Text style={[styles.developerName, { color: theme.text }]}>
                    Equipe GenTracker
                  </Text>
                  <Text
                    style={[
                      styles.developerRole,
                      { color: theme.textSecondary },
                    ]}
                  >
                    Desenvolvimento & Design
                  </Text>
                </View>
              </View>
            </View>
          </View>

          {}
          {}

          {}
          <View
            style={[
              styles.copyrightCard,
              { backgroundColor: theme.background },
            ]}
          >
            <Text style={[styles.copyrightText, { color: theme.text }]}>
              © 2025 GenTracker. Todos os direitos reservados.
            </Text>
            <Text
              style={[styles.copyrightSubtext, { color: theme.textSecondary }]}
            >
              Desenvolvido com ❤️ para facilitar suas compras
            </Text>
          </View>
        </ScrollView>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
  },
  title: {
    fontSize: 20,
    fontWeight: "bold",
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  appCard: {
    borderRadius: 16,
    padding: 32,
    alignItems: "center",
    marginBottom: 24,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  appTagline: {
    fontSize: 14,
    textAlign: "center",
    marginBottom: 16,
  },
  versionBadge: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  versionText: {
    fontSize: 12,
    fontWeight: "600",
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 12,
  },
  infoCard: {
    borderRadius: 16,
    padding: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  infoText: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 16,
  },
  featuresList: {
    gap: 12,
  },
  featureItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  featureText: {
    fontSize: 14,
    flex: 1,
  },
  developerInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
  },
  developerText: {
    flex: 1,
  },
  developerName: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 4,
  },
  developerRole: {
    fontSize: 14,
  },
  linkCard: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    gap: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  linkInfo: {
    flex: 1,
  },
  linkTitle: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 4,
  },
  linkSubtitle: {
    fontSize: 12,
  },
  copyrightCard: {
    borderRadius: 12,
    padding: 20,
    alignItems: "center",
  },
  copyrightText: {
    fontSize: 12,
    marginBottom: 4,
    textAlign: "center",
  },
  copyrightSubtext: {
    fontSize: 11,
    textAlign: "center",
  },
});
