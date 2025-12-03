import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useTheme } from "../../context/ThemeContext";

interface QuickActionCardProps {
  title: string;
  subtitle: string;
  icon: string;
  color: string;
  onPress: () => void;
}

function QuickActionCardComponent({
  title,
  subtitle,
  icon,
  color,
  onPress,
}: QuickActionCardProps) {
  const { theme } = useTheme();

  return (
    <TouchableOpacity
      style={[
        styles.actionCard,
        { backgroundColor: theme.backgroundSecondary },
      ]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={[styles.actionIcon, { backgroundColor: `${color}15` }]}>
        <Ionicons name={icon as any} size={24} color={color} />
      </View>
      <Text
        style={[styles.actionTitle, { color: theme.text }]}
        numberOfLines={1}
        ellipsizeMode="tail"
        allowFontScaling={false}
      >
        {title}
      </Text>
      <Text
        style={[styles.actionSubtitle, { color: theme.textSecondary }]}
        numberOfLines={2}
        allowFontScaling={false}
      >
        {subtitle}
      </Text>
    </TouchableOpacity>
  );
}

const QuickActionCard = React.memo(QuickActionCardComponent);
export default QuickActionCard;

const styles = StyleSheet.create({
  actionCard: {
    borderRadius: 12,
    padding: 16,
    width: "48%",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  actionIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
  },
  actionTitle: {
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 4,
    textAlign: "center",
  },
  actionSubtitle: {
    fontSize: 12,
    textAlign: "center",
    lineHeight: 16,
  },
});
