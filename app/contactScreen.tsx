

import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import {
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import ScreenContainer from "../components/ui/ScreenContainer";
import { useTheme } from "../context/ThemeContext";

export default function ContactScreen() {
  const router = useRouter();
  const { theme } = useTheme();

  const handleEmail = () => {
    Linking.openURL("mailto:nykolaskauansilva@gmail.com");
  };

  const handleEmail2 = () => {
    Linking.openURL("mailto:elielrodrigocordeiro@gmail.com");
  };

  const handleWhatsApp = () => {
    Linking.openURL("https://wa.me/5511999999999");
  };

  const handleWhatsApp2 = () => {
    Linking.openURL("https://wa.me/5511999999999");
  };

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
          <Text style={[styles.title, { color: theme.text }]}>Contato</Text>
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
              styles.introCard,
              { backgroundColor: theme.backgroundSecondary },
            ]}
          >
            <View
              style={[
                styles.iconCircle,
                { backgroundColor: theme.primaryLight },
              ]}
            >
              <Ionicons name="mail" size={32} color={theme.primary} />
            </View>
            <Text style={[styles.introTitle, { color: theme.text }]}>
              Entre em Contato
            </Text>
            <Text style={[styles.introText, { color: theme.textSecondary }]}>
              Nossa equipe está sempre disponível para ajudar você. Escolha o
              canal de preferência abaixo.
            </Text>
          </View>

          {}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              Canais de Atendimento
            </Text>

            <TouchableOpacity
              style={[
                styles.contactCard,
                { backgroundColor: theme.backgroundSecondary },
              ]}
              onPress={handleEmail}
              activeOpacity={0.7}
            >
              <View
                style={[
                  styles.contactIconContainer,
                  { backgroundColor: theme.backgroundTertiary },
                ]}
              >
                <Ionicons name="mail-outline" size={24} color={theme.primary} />
              </View>
              <View style={styles.contactInfo}>
                <Text style={[styles.contactTitle, { color: theme.text }]}>
                  Email
                </Text>
                <Text style={[styles.contactValue, { color: theme.primary }]}>
                  nykolaskauansilva@gmail.com
                </Text>
              </View>
              <Ionicons
                name="chevron-forward"
                size={20}
                color={theme.textSecondary}
              />
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.contactCard,
                { backgroundColor: theme.backgroundSecondary },
              ]}
              onPress={handleEmail2}
              activeOpacity={0.7}
            >
              <View
                style={[
                  styles.contactIconContainer,
                  { backgroundColor: theme.backgroundTertiary },
                ]}
              >
                <Ionicons name="mail-outline" size={24} color={theme.primary} />
              </View>
              <View style={styles.contactInfo}>
                <Text style={[styles.contactTitle, { color: theme.text }]}>
                  Email
                </Text>
                <Text style={[styles.contactValue, { color: theme.primary }]}>
                  elielrodrigocordeiro@gmail.com
                </Text>
              </View>
              <Ionicons
                name="chevron-forward"
                size={20}
                color={theme.textSecondary}
              />
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.contactCard,
                { backgroundColor: theme.backgroundSecondary },
              ]}
              onPress={handleWhatsApp}
              activeOpacity={0.7}
            >
              <View
                style={[
                  styles.contactIconContainer,
                  { backgroundColor: theme.backgroundTertiary },
                ]}
              >
                <Ionicons name="logo-whatsapp" size={24} color="#25D366" />
              </View>
              <View style={styles.contactInfo}>
                <Text style={[styles.contactTitle, { color: theme.text }]}>
                  WhatsApp
                </Text>
                <Text style={[styles.contactValue, { color: theme.primary }]}>
                  (51) 99303-0928
                </Text>
              </View>
              <Ionicons
                name="chevron-forward"
                size={20}
                color={theme.textSecondary}
              />
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.contactCard,
                { backgroundColor: theme.backgroundSecondary },
              ]}
              onPress={handleWhatsApp2}
              activeOpacity={0.7}
            >
              <View
                style={[
                  styles.contactIconContainer,
                  { backgroundColor: theme.backgroundTertiary },
                ]}
              >
                <Ionicons name="logo-whatsapp" size={24} color="#25D366" />
              </View>
              <View style={styles.contactInfo}>
                <Text style={[styles.contactTitle, { color: theme.text }]}>
                  WhatsApp
                </Text>
                <Text style={[styles.contactValue, { color: theme.primary }]}>
                  (45) 98436-092
                </Text>
              </View>
              <Ionicons
                name="chevron-forward"
                size={20}
                color={theme.textSecondary}
              />
            </TouchableOpacity>
          </View>

          {}
          {}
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
  introCard: {
    borderRadius: 16,
    padding: 24,
    alignItems: "center",
    marginBottom: 24,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  introTitle: {
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 8,
  },
  introText: {
    fontSize: 14,
    textAlign: "center",
    lineHeight: 20,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 12,
  },
  contactCard: {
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
  contactIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: "center",
    alignItems: "center",
  },
  contactInfo: {
    flex: 1,
  },
  contactTitle: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 4,
  },
  contactValue: {
    fontSize: 14,
    marginBottom: 2,
  },
  contactSubtitle: {
    fontSize: 12,
  },
  suggestionCard: {
    flexDirection: "row",
    borderRadius: 12,
    padding: 16,
    gap: 12,
    borderWidth: 1,
  },
  suggestionContent: {
    flex: 1,
  },
  suggestionTitle: {
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 4,
  },
  suggestionText: {
    fontSize: 12,
    lineHeight: 18,
  },
});
