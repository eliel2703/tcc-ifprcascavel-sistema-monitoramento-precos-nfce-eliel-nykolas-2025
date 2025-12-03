

import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useTheme } from "../../context/ThemeContext";
import type { Connection } from "../../types/connections";
import type { ShoppingList } from "../../services/firebaseService";

interface ShareListModalProps {
  visible: boolean;
  list: ShoppingList | null;
  connections: Connection[];
  onClose: () => void;
  onShare: (userIds: string[]) => Promise<void>;
  loading?: boolean;
}

export default function ShareListModal({
  visible,
  list,
  connections,
  onClose,
  onShare,
  loading = false,
}: ShareListModalProps) {
  const { theme } = useTheme();
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);

  useEffect(() => {
    if (visible && list) {

      setSelectedUsers(list.sharedWith || []);
    }
  }, [visible, list]);

  const toggleUser = (userId: string) => {
    setSelectedUsers((prev) =>
      prev.includes(userId)
        ? prev.filter((id) => id !== userId)
        : [...prev, userId]
    );
  };

  const handleShare = async () => {
    await onShare(selectedUsers);
    setSelectedUsers([]);
  };


  const isUnsharing =
    (list?.sharedWith?.length ?? 0) > 0 && selectedUsers.length === 0;

  const renderConnection = ({ item }: { item: Connection }) => {
    const isSelected = selectedUsers.includes(item.connectionUserId);

    return (
      <TouchableOpacity
        style={[
          styles.connectionItem,
          { backgroundColor: theme.backgroundSecondary },
          isSelected && { backgroundColor: theme.primaryLight },
        ]}
        onPress={() => toggleUser(item.connectionUserId)}
        activeOpacity={0.7}
      >
        <View
          style={[
            styles.avatar,
            {
              backgroundColor: isSelected
                ? theme.primary
                : theme.backgroundTertiary,
            },
          ]}
        >
          <Ionicons
            name="person"
            size={24}
            color={isSelected ? "#FFFFFF" : theme.textSecondary}
          />
        </View>

        <View style={styles.connectionInfo}>
          <Text
            style={[
              styles.connectionName,
              { color: isSelected ? theme.primary : theme.text },
            ]}
          >
            {item.userName}
          </Text>
          <Text
            style={[
              styles.connectionEmail,
              { color: isSelected ? theme.primary : theme.textSecondary },
            ]}
          >
            {item.userEmail}
          </Text>
        </View>

        {isSelected && (
          <View style={[styles.checkmark, { backgroundColor: theme.success }]}>
            <Ionicons name="checkmark" size={18} color="#FFFFFF" />
          </View>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={[styles.container, { backgroundColor: theme.background }]}>
          {}
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <Ionicons name="share-social" size={24} color={theme.primary} />
              <Text style={[styles.title, { color: theme.text }]}>
                Compartilhar Lista
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} disabled={loading}>
              <Ionicons name="close" size={28} color={theme.textSecondary} />
            </TouchableOpacity>
          </View>

          {}
          {list && (
            <View
              style={[
                styles.listInfo,
                { backgroundColor: theme.backgroundSecondary },
              ]}
            >
              <Ionicons name="list" size={20} color={theme.primary} />
              <Text
                style={[styles.listName, { color: theme.text }]}
                numberOfLines={1}
              >
                {list.name}
              </Text>
            </View>
          )}

          {}
          <Text style={[styles.instructions, { color: theme.textSecondary }]}>
            Selecione com quem você deseja compartilhar esta lista:
          </Text>

          {}
          <View style={styles.listContainer}>
            {connections.length === 0 ? (
              <View style={styles.emptyState}>
                <Ionicons
                  name="people-outline"
                  size={48}
                  color={theme.textSecondary}
                />
                <Text style={[styles.emptyTitle, { color: theme.text }]}>
                  Sem conexões
                </Text>
                <Text
                  style={[styles.emptySubtitle, { color: theme.textSecondary }]}
                >
                  Adicione conexões para compartilhar listas
                </Text>
              </View>
            ) : (
              <FlatList
                data={connections}
                keyExtractor={(item) => item.id}
                renderItem={renderConnection}
                contentContainerStyle={styles.listContent}
                showsVerticalScrollIndicator={true}
              />
            )}
          </View>

          {}
          <View style={styles.footer}>
            <Text
              style={[styles.selectedCount, { color: theme.textSecondary }]}
            >
              {selectedUsers.length}{" "}
              {selectedUsers.length === 1
                ? "pessoa selecionada"
                : "pessoas selecionadas"}
            </Text>

            <View style={styles.actions}>
              <TouchableOpacity
                style={[
                  styles.button,
                  styles.cancelButton,
                  { backgroundColor: theme.backgroundSecondary },
                ]}
                onPress={onClose}
                disabled={loading}
              >
                <Text style={[styles.cancelButtonText, { color: theme.text }]}>
                  Cancelar
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.button,
                  styles.shareButton,
                  {
                    backgroundColor: isUnsharing ? theme.error : theme.primary,
                  },
                  loading && styles.disabledButton,
                ]}
                onPress={handleShare}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <>
                    <Ionicons
                      name={isUnsharing ? "close-circle" : "share"}
                      size={18}
                      color="#FFFFFF"
                    />
                    <Text style={styles.shareButtonText}>
                      {isUnsharing ? "Descompartilhar" : "Compartilhar"}
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  container: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    height: "85%",
    flexDirection: "column",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 20,
    paddingBottom: 16,
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  title: {
    fontSize: 20,
    fontWeight: "bold",
  },
  listInfo: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 20,
    marginBottom: 16,
    padding: 12,
    borderRadius: 12,
    gap: 8,
  },
  listName: {
    fontSize: 16,
    fontWeight: "600",
    flex: 1,
  },
  instructions: {
    fontSize: 14,
    marginHorizontal: 20,
    marginBottom: 16,
  },
  listContainer: {
    flex: 1,
    minHeight: 100,
    flexShrink: 1,
  },
  list: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  connectionItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    borderRadius: 12,
    marginBottom: 8,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  connectionInfo: {
    flex: 1,
  },
  connectionName: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 2,
  },
  connectionEmail: {
    fontSize: 13,
  },
  checkmark: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
  },
  emptyState: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 40,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: "600",
    marginTop: 16,
  },
  emptySubtitle: {
    fontSize: 14,
    marginTop: 8,
    textAlign: "center",
  },
  footer: {
    padding: 20,
    paddingTop: 16,
    paddingBottom: 20,
    borderTopWidth: 1,
    borderTopColor: "rgba(0,0,0,0.05)",
    backgroundColor: "transparent",
    flexShrink: 0,
  },
  selectedCount: {
    fontSize: 13,
    marginBottom: 12,
    textAlign: "center",
  },
  actions: {
    flexDirection: "row",
    gap: 12,
  },
  button: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 14,
    borderRadius: 12,
    gap: 8,
  },
  cancelButton: {},
  cancelButtonText: {
    fontSize: 16,
    fontWeight: "600",
  },
  shareButton: {},
  shareButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "600",
  },
  disabledButton: {
    opacity: 0.5,
  },
});
