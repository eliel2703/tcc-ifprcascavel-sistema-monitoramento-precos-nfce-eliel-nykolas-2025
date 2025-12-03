

import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useTheme } from "../../context/ThemeContext";
import type { Connection } from "../../types/connections";

interface ConnectionCardProps {
  connection: Connection;
  onPress?: () => void;
  onRemove?: () => void;
}

export default function ConnectionCard({
  connection,
  onPress,
  onRemove,
}: ConnectionCardProps) {
  const { theme } = useTheme();

  const formatDate = (date?: Date) => {
    if (!date) return "";
    return new Intl.DateTimeFormat("pt-BR", {
      day: "2-digit",
      month: "short",
    }).format(date);
  };

  return (
    <TouchableOpacity
      style={[styles.card, { backgroundColor: theme.backgroundSecondary }]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={styles.content}>
        {}
        <View style={[styles.avatar, { backgroundColor: theme.primaryLight }]}>
          <Ionicons name="person" size={24} color={theme.primary} />
        </View>

        {}
        <View style={styles.info}>
          <Text style={[styles.name, { color: theme.text }]} numberOfLines={1}>
            {connection.userName || "Usuário"}
          </Text>
          {connection.connectionMethod === "email" && connection.userEmail && (
            <Text
              style={[styles.email, { color: theme.textSecondary }]}
              numberOfLines={1}
            >
              {connection.userEmail}
            </Text>
          )}
          {connection.acceptedAt && (
            <Text style={[styles.date, { color: theme.textTertiary }]}>
              Conectados desde {formatDate(connection.acceptedAt)}
            </Text>
          )}
        </View>

        {}
        {onRemove && (
          <TouchableOpacity
            style={[styles.removeButton, { backgroundColor: theme.errorLight }]}
            onPress={onRemove}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons name="close" size={20} color={theme.error} />
          </TouchableOpacity>
        )}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 1,
  },
  content: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  info: {
    flex: 1,
  },
  name: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 4,
  },
  email: {
    fontSize: 13,
    marginBottom: 2,
  },
  date: {
    fontSize: 11,
    marginTop: 2,
  },
  removeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    marginLeft: 8,
  },
});
