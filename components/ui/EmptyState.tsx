import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTheme } from "../../context/ThemeContext";


interface EmptyStateProps {
  icon: string;
  title: string;
  subtitle: string;
  size?: number;
}


function EmptyStateComponent({
  icon,
  title,
  subtitle,
  size = 64,
}: EmptyStateProps) {
  const { theme } = useTheme();

  return (
    <View style={styles.emptyState}>
      <Ionicons name={icon as any} size={size} color={theme.textSecondary} />
      <Text style={[styles.emptyTitle, { color: theme.text }]}>{title}</Text>
      <Text style={[styles.emptySubtitle, { color: theme.textSecondary }]}>
        {subtitle}
      </Text>
    </View>
  );
}


const EmptyState = React.memo(EmptyStateComponent);
export default EmptyState;

const styles = StyleSheet.create({
  emptyState: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 20,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: "600",
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    textAlign: "center",
    lineHeight: 20,
  },
});
