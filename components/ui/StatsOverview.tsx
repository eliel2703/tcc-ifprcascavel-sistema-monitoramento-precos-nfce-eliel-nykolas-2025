import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useTheme } from "../../context/ThemeContext";
import { useUserStats } from "../../hooks/useUserStats";
import { statsService } from "../../services/statsService";

interface StatsOverviewProps {
  variant?: "compact" | "detailed";
  onPress?: () => void;
}

function StatsOverviewComponent({
  variant = "compact",
  onPress,
}: StatsOverviewProps) {
  const { theme } = useTheme();
  const { userStats, loading } = useUserStats();

  if (loading || !userStats) {
    return (
      <View
        style={[
          styles.container,
          { backgroundColor: theme.backgroundSecondary },
          variant === "compact" ? styles.compact : styles.detailed,
        ]}
      >
        <Text style={[styles.loadingText, { color: theme.textSecondary }]}>
          Carregando estatísticas...
        </Text>
      </View>
    );
  }

  const Container = onPress ? TouchableOpacity : View;

  return (
    <Container
      style={[
        styles.container,
        { backgroundColor: theme.backgroundSecondary },
        variant === "compact" ? styles.compact : styles.detailed,
      ]}
      onPress={onPress}
      activeOpacity={onPress ? 0.7 : 1}
    >
      {onPress && (
        <View style={styles.header}>
          <Text style={[styles.title, { color: theme.text }]}>
            Suas Estatísticas
          </Text>
          <Ionicons
            name="chevron-forward"
            size={20}
            color={theme.textSecondary}
          />
        </View>
      )}

      <View style={styles.statsGrid}>
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: theme.text }]}>
            {userStats.totalProducts}
          </Text>
          <Text style={[styles.statLabel, { color: theme.textSecondary }]}>
            Produtos
          </Text>
        </View>

        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: theme.text }]}>
            {userStats.totalInvoices}
          </Text>
          <Text style={[styles.statLabel, { color: theme.textSecondary }]}>
            Notas Fiscais
          </Text>
        </View>

        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: theme.text }]}>
            {userStats.totalLists}
          </Text>
          <Text style={[styles.statLabel, { color: theme.textSecondary }]}>
            Listas
          </Text>
        </View>

        <View style={styles.statItem}>
          <Text
            style={[
              styles.statValue,
              styles.savingsValue,
              { color: theme.success },
            ]}
          >
            R$ {statsService.formatCurrencyValue(userStats.totalSavings)}
          </Text>
          <Text style={[styles.statLabel, { color: theme.textSecondary }]}>
            Economizado
          </Text>
        </View>
      </View>

      {variant === "detailed" && (
        <View style={[styles.extraStats, { borderTopColor: theme.border }]}>
          <View style={styles.extraStatRow}>
            <Text
              style={[styles.extraStatLabel, { color: theme.textSecondary }]}
            >
              Gasto Total:
            </Text>
            <Text style={[styles.extraStatValue, { color: theme.text }]}>
              R$ {statsService.formatCurrencyValue(userStats.totalSpent)}
            </Text>
          </View>

          <View style={styles.extraStatRow}>
            <Text
              style={[styles.extraStatLabel, { color: theme.textSecondary }]}
            >
              Gasto Médio:
            </Text>
            <Text style={[styles.extraStatValue, { color: theme.text }]}>
              R${" "}
              {statsService.formatCurrencyValue(userStats.averageInvoiceValue)}
            </Text>
          </View>

          <View style={styles.extraStatRow}>
            <Text
              style={[styles.extraStatLabel, { color: theme.textSecondary }]}
            >
              Loja Favorita:
            </Text>
            <Text
              style={[
                styles.extraStatValue,
                styles.storeValue,
                { color: theme.primary },
              ]}
              numberOfLines={1}
            >
              {userStats.mostShoppedStore}
            </Text>
          </View>

          <View style={styles.extraStatRow}>
            <Text
              style={[styles.extraStatLabel, { color: theme.textSecondary }]}
            >
              Gasto Este Mês:
            </Text>
            <Text
              style={[
                styles.extraStatValue,
                styles.monthValue,
                { color: theme.warning },
              ]}
            >
              R$ {statsService.formatCurrencyValue(userStats.currentMonthSpent)}
            </Text>
          </View>
        </View>
      )}
    </Container>
  );
}

const StatsOverview = React.memo(StatsOverviewComponent);
export default StatsOverview;

const styles = StyleSheet.create({
  container: {
    borderRadius: 12,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  compact: {

  },
  detailed: {
    padding: 20,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: "bold",
  },
  loadingText: {
    fontSize: 14,
    textAlign: "center",
    padding: 20,
  },
  statsGrid: {
    flexDirection: "row",
    justifyContent: "space-around",
    marginBottom: 12,
  },
  statItem: {
    alignItems: "center",
    flex: 1,
  },
  statValue: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 4,
  },
  savingsValue: {

  },
  statLabel: {
    fontSize: 12,
    textAlign: "center",
  },
  extraStats: {
    borderTopWidth: 1,
    paddingTop: 16,
    marginTop: 4,
  },
  extraStatRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  extraStatLabel: {
    fontSize: 14,
    flex: 1,
  },
  extraStatValue: {
    fontSize: 14,
    fontWeight: "600",
    textAlign: "right",
    flex: 1,
  },
  storeValue: {

  },
  monthValue: {

  },
});
