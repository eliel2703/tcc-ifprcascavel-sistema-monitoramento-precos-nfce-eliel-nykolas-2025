import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTheme } from "../../context/ThemeContext";

interface StatItemProps {
  number: string | number;
  label: string;
}

interface StatsCardProps {
  stats: StatItemProps[];
}

function StatsCardComponent({ stats }: StatsCardProps) {
  const { theme } = useTheme();

  return (
    <View
      style={[styles.statsCard, { backgroundColor: theme.backgroundSecondary }]}
    >
      {stats.map((stat, index) => (
        <View key={index} style={styles.statContainer}>
          <View style={styles.statItem}>
            <Text
              style={[styles.statNumber, { color: theme.primary }]}
              numberOfLines={1}
              ellipsizeMode="tail"
              allowFontScaling={false}
            >
              {stat.number}
            </Text>
            <Text
              style={[styles.statLabel, { color: theme.textSecondary }]}
              numberOfLines={2}
              ellipsizeMode="tail"
              allowFontScaling={false}
            >
              {stat.label}
            </Text>
          </View>
          {index < stats.length - 1 && (
            <View
              style={[styles.statDivider, { backgroundColor: theme.border }]}
            />
          )}
        </View>
      ))}
    </View>
  );
}

const StatsCard = React.memo(StatsCardComponent);
export default StatsCard;

const styles = StyleSheet.create({
  statsCard: {
    borderRadius: 16,
    padding: 20,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  statContainer: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
  },
  statItem: {
    flex: 1,
    alignItems: "center",
    paddingHorizontal: 4,
  },
  statNumber: {
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 11,
    textAlign: "center",
    lineHeight: 14,
  },
  statDivider: {
    width: 1,
    height: 40,
    marginLeft: 10,
  },
});
