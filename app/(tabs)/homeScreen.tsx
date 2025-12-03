

import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import Logo from "../../components/ui/Logo";
import MonthlyBudgetCard from "../../components/ui/MonthlyBudgetCard";
import ScreenContainer from "../../components/ui/ScreenContainer";
import Toast from "../../components/ui/Toast";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import { useToast } from "../../hooks/useToast";
import { useUserStats } from "../../hooks/useUserStats";
import { updateMonthlyBudget } from "../../services/authService";
import { statsService } from "../../services/statsService";

export default function HomeScreen() {
  const { user, userData, refreshUserData } = useAuth();
  const { theme, isDark } = useTheme();
  const router = useRouter();
  const { userStats, refreshStats } = useUserStats();
  const { toast, showSuccess, showError, hideToast } = useToast();

  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = async () => {
    setRefreshing(true);
    await refreshStats();
    setRefreshing(false);
  };

  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return "Bom dia";
    if (hour < 18) return "Boa tarde";
    return "Boa noite";
  }, []);

  const handleUpdateBudget = async (newBudget: number) => {
    if (!user) return;

    const result = await updateMonthlyBudget(user.uid, newBudget);
    if (result.success) {
      showSuccess("Sucesso!", "Orçamento atualizado");
      await refreshUserData();
      await refreshStats();
    } else {
      showError("Erro", result.error || "Falha ao atualizar");
    }
  };

  return (
    <ScreenContainer
      statusBarStyle="light-content"
      backgroundColor={theme.primary}
      edges={["bottom", "left", "right"]}
      hideStatusBar={true}
    >
      <Toast {...toast} onDismiss={hideToast} />

      <ScrollView
        style={[styles.container, { backgroundColor: theme.background }]}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {}
        <LinearGradient
          colors={isDark ? ["#1e3a8a", "#1e40af"] : ["#3498DB", "#2980B9"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.header}
        >
          {}
          <View style={styles.logoContainer}>
            <Logo variant="logo" color="fullwhite" size="small" />
          </View>

          <View style={styles.headerContent}>
            <View>
              <Text style={styles.greeting} numberOfLines={1}>
                {greeting},
              </Text>
              <Text
                style={styles.userName}
                numberOfLines={1}
                ellipsizeMode="tail"
              >
                {user?.displayName?.split(" ")[0] || "Usuário"}
              </Text>
            </View>
            <TouchableOpacity
              style={styles.notificationButton}
              onPress={() => router.push("/(tabs)/profileScreen")}
            >
              <Ionicons name="person-circle-outline" size={32} color="#FFF" />
            </TouchableOpacity>
          </View>

          {}
          <View style={styles.statsRow}>
            <View
              style={[
                styles.statCard,
                { backgroundColor: theme.backgroundSecondary },
              ]}
            >
              <Ionicons
                name="receipt-outline"
                size={24}
                color={theme.primary}
              />
              <Text
                style={[styles.statNumber, { color: theme.text }]}
                numberOfLines={1}
                ellipsizeMode="tail"
                allowFontScaling={false}
              >
                {userStats?.totalInvoices || 0}
              </Text>
              <Text
                style={[styles.statLabel, { color: theme.textSecondary }]}
                numberOfLines={1}
                allowFontScaling={false}
              >
                Notas
              </Text>
            </View>

            <View
              style={[
                styles.statCard,
                { backgroundColor: theme.backgroundSecondary },
              ]}
            >
              <Ionicons name="cart-outline" size={24} color={theme.success} />
              <Text
                style={[styles.statNumber, { color: theme.text }]}
                numberOfLines={1}
                ellipsizeMode="tail"
                allowFontScaling={false}
              >
                {userStats?.totalProducts || 0}
              </Text>
              <Text
                style={[styles.statLabel, { color: theme.textSecondary }]}
                numberOfLines={1}
                allowFontScaling={false}
              >
                Produtos
              </Text>
            </View>

            <View
              style={[
                styles.statCard,
                { backgroundColor: theme.backgroundSecondary },
              ]}
            >
              <Ionicons name="list-outline" size={24} color={theme.warning} />
              <Text
                style={[styles.statNumber, { color: theme.text }]}
                numberOfLines={1}
                ellipsizeMode="tail"
                allowFontScaling={false}
              >
                {userStats?.totalLists || 0}
              </Text>
              <Text
                style={[styles.statLabel, { color: theme.textSecondary }]}
                numberOfLines={1}
                allowFontScaling={false}
              >
                Listas
              </Text>
            </View>

            <View
              style={[
                styles.statCard,
                { backgroundColor: theme.backgroundSecondary },
              ]}
            >
              <Ionicons
                name="trending-down-outline"
                size={24}
                color={theme.error}
              />
              <Text
                style={[styles.statNumber, { color: theme.text }]}
                numberOfLines={1}
                ellipsizeMode="tail"
                allowFontScaling={false}
              >
                {userStats
                  ? `${statsService.formatCurrencyValue(
                      userStats.totalSavings
                    )}`
                  : "0"}
              </Text>
              <Text
                style={[styles.statLabel, { color: theme.textSecondary }]}
                numberOfLines={1}
                allowFontScaling={false}
              >
                Poupou
              </Text>
            </View>
          </View>
        </LinearGradient>

        {}
        {userStats && (
          <View style={styles.budgetSection}>
            <MonthlyBudgetCard
              currentSpent={userStats.currentMonthSpent}
              budgetLimit={userData?.monthlyBudget || 0}
              onUpdateBudget={handleUpdateBudget}
            />
          </View>
        )}

        {}
        <View style={styles.section}>
          <Text
            style={[styles.sectionTitle, { color: theme.text }]}
            numberOfLines={1}
          >
            Ações Rápidas
          </Text>

          <View style={styles.actionsGrid}>
            <TouchableOpacity
              style={[
                styles.actionCard,
                { backgroundColor: theme.primaryLight },
              ]}
              onPress={() => router.push("/(tabs)/qrScreen")}
              activeOpacity={0.7}
            >
              <View
                style={[styles.actionIcon, { backgroundColor: theme.primary }]}
              >
                <Ionicons name="qr-code" size={28} color="#FFF" />
              </View>
              <Text
                style={[styles.actionTitle, { color: theme.text }]}
                numberOfLines={1}
              >
                Escanear
              </Text>
              <Text
                style={[styles.actionSubtitle, { color: theme.textSecondary }]}
                numberOfLines={1}
              >
                QR Code
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.actionCard,
                { backgroundColor: theme.successLight },
              ]}
              onPress={() => router.push("/(tabs)/listsScreen")}
              activeOpacity={0.7}
            >
              <View
                style={[styles.actionIcon, { backgroundColor: theme.success }]}
              >
                <Ionicons name="add-circle" size={28} color="#FFF" />
              </View>
              <Text
                style={[styles.actionTitle, { color: theme.text }]}
                numberOfLines={1}
              >
                Nova Lista
              </Text>
              <Text
                style={[styles.actionSubtitle, { color: theme.textSecondary }]}
                numberOfLines={1}
              >
                Compras
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.actionCard,
                { backgroundColor: theme.warningLight },
              ]}
              onPress={() => router.push("/(tabs)/historyScreen")}
              activeOpacity={0.7}
            >
              <View
                style={[styles.actionIcon, { backgroundColor: theme.warning }]}
              >
                <Ionicons name="time" size={28} color="#FFF" />
              </View>
              <Text
                style={[styles.actionTitle, { color: theme.text }]}
                numberOfLines={1}
              >
                Histórico
              </Text>
              <Text
                style={[styles.actionSubtitle, { color: theme.textSecondary }]}
                numberOfLines={1}
              >
                Ver tudo
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.actionCard, { backgroundColor: theme.errorLight }]}
              onPress={() => router.push("/(tabs)/profileScreen")}
              activeOpacity={0.7}
            >
              <View
                style={[styles.actionIcon, { backgroundColor: theme.error }]}
              >
                <Ionicons name="person" size={28} color="#FFF" />
              </View>
              <Text
                style={[styles.actionTitle, { color: theme.text }]}
                numberOfLines={1}
              >
                Perfil
              </Text>
              <Text
                style={[styles.actionSubtitle, { color: theme.textSecondary }]}
                numberOfLines={1}
              >
                Configurar
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 120,
  },
  header: {
    paddingTop: 20,
    paddingBottom: 30,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  logoContainer: {
    alignItems: "center",
    marginTop: 30,
    marginBottom: 16,
  },
  headerContent: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 24,
  },
  greeting: {
    fontSize: 16,
    color: "#FFFFFF",
    fontWeight: "500",
  },
  userName: {
    fontSize: 28,
    color: "#FFFFFF",
    fontWeight: "bold",
    marginTop: 4,
  },
  notificationButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    justifyContent: "center",
    alignItems: "center",
  },
  statsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 10,
  },
  statCard: {
    flex: 1,
    borderRadius: 16,
    padding: 12,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
    minWidth: 0,
  },
  statNumber: {
    fontSize: 12,
    fontWeight: "bold",
    marginTop: 8,
  },
  statLabel: {
    fontSize: 9,
    marginTop: 4,
    textAlign: "center",
  },
  budgetSection: {
    paddingHorizontal: 20,
    marginTop: 20,
  },
  section: {
    paddingHorizontal: 20,
    marginTop: 24,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "bold",
  },
  seeAllText: {
    fontSize: 14,
    color: "#3498DB",
    fontWeight: "600",
  },
  actionsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  actionCard: {
    width: "48%",
    borderRadius: 16,
    padding: 16,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 1,
  },
  actionIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
  },
  actionTitle: {
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 4,
  },
  actionSubtitle: {
    fontSize: 12,
  },
  activityContainer: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 1,
  },
  activityItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  activityIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  activityInfo: {
    flex: 1,
  },
  activityTitle: {
    fontSize: 15,
    fontWeight: "600",
    color: "#1F2937",
    marginBottom: 2,
  },
  activitySubtitle: {
    fontSize: 13,
    color: "#6B7280",
  },
  activityDate: {
    fontSize: 12,
    color: "#9CA3AF",
  },
  emptyState: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 48,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 1,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#1F2937",
    marginTop: 16,
  },
  emptySubtitle: {
    fontSize: 14,
    color: "#6B7280",
    textAlign: "center",
    marginTop: 8,
  },
});
