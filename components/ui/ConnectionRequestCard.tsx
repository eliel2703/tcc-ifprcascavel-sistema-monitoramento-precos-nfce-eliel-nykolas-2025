

import { Ionicons } from "@expo/vector-icons";
import React from "react";
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ActivityIndicator,
} from "react-native";
import { useTheme } from "../../context/ThemeContext";
import type { Connection } from "../../types/connections";

interface ConnectionRequestCardProps {
  request: Connection;
  type: "received" | "sent";
  onAccept?: () => void;
  onReject?: () => void;
  loading?: boolean;
}

export default function ConnectionRequestCard({
  request,
  type,
  onAccept,
  onReject,
  loading = false,
}: ConnectionRequestCardProps) {
  const { theme } = useTheme();

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat("pt-BR", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    }).format(date);
  };

  return (
    <View style={[styles.card, { backgroundColor: theme.backgroundSecondary }]}>
      <View style={styles.content}>
        {}
        <View
          style={[
            styles.avatar,
            {
              backgroundColor:
                type === "received"
                  ? theme.primaryLight
                  : theme.backgroundTertiary,
            },
          ]}
        >
          <Ionicons
            name={type === "received" ? "person-add" : "hourglass-outline"}
            size={24}
            color={type === "received" ? theme.primary : theme.textSecondary}
          />
        </View>

        {}
        <View style={styles.info}>
          <Text style={[styles.name, { color: theme.text }]} numberOfLines={1}>
            {request.userName || "Usuário"}
          </Text>
          {request.connectionMethod === "email" && request.userEmail && (
            <Text
              style={[styles.email, { color: theme.textSecondary }]}
              numberOfLines={1}
            >
              {request.userEmail}
            </Text>
          )}
          <Text style={[styles.date, { color: theme.textTertiary }]}>
            {type === "received" ? "Enviou em" : "Enviado em"}{" "}
            {formatDate(request.requestedAt)}
          </Text>
        </View>
      </View>

      {}
      {type === "received" && (
        <View style={styles.actions}>
          <TouchableOpacity
            style={[
              styles.button,
              styles.rejectButton,
              { backgroundColor: theme.errorLight },
            ]}
            onPress={onReject}
            disabled={loading}
            activeOpacity={0.7}
          >
            {loading ? (
              <ActivityIndicator size="small" color={theme.error} />
            ) : (
              <>
                <Ionicons name="close" size={18} color={theme.error} />
                <Text style={[styles.buttonText, { color: theme.error }]}>
                  Recusar
                </Text>
              </>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.button,
              styles.acceptButton,
              { backgroundColor: theme.success },
            ]}
            onPress={onAccept}
            disabled={loading}
            activeOpacity={0.7}
          >
            {loading ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <>
                <Ionicons name="checkmark" size={18} color="#FFFFFF" />
                <Text style={[styles.buttonText, { color: "#FFFFFF" }]}>
                  Aceitar
                </Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      )}

      {}
      {type === "sent" && (
        <View style={styles.statusContainer}>
          <View
            style={[
              styles.statusBadge,
              { backgroundColor: theme.warningLight },
            ]}
          >
            <Ionicons name="time-outline" size={14} color={theme.warning} />
            <Text style={[styles.statusText, { color: theme.warning }]}>
              Pendente
            </Text>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 12,
    marginBottom: 12,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 1,
  },
  content: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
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
  actions: {
    flexDirection: "row",
    gap: 8,
  },
  button: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    gap: 6,
  },
  rejectButton: {},
  acceptButton: {},
  buttonText: {
    fontSize: 14,
    fontWeight: "600",
  },
  statusContainer: {
    alignItems: "flex-start",
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    gap: 4,
  },
  statusText: {
    fontSize: 12,
    fontWeight: "600",
  },
});
