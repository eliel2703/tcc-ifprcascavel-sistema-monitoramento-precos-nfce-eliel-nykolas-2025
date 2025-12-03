

import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import ConnectionCard from "../components/ui/ConnectionCard";
import ConnectionRequestCard from "../components/ui/ConnectionRequestCard";
import ConfirmDialog from "../components/ui/ConfirmDialog";
import EmptyState from "../components/ui/EmptyState";
import ScreenContainer from "../components/ui/ScreenContainer";
import Toast from "../components/ui/Toast";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { useToast } from "../hooks/useToast";
import {
  acceptConnectionRequest,
  generateUniqueCode,
  getConnections,
  getPendingRequests,
  getSentRequests,
  rejectConnectionRequest,
  removeConnection,
  searchUserByCode,
  searchUserByEmail,
  sendConnectionRequest,
  subscribeToConnections,
} from "../services/connectionService";
import type { Connection, PublicUserInfo } from "../types/connections";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import { db } from "../config/firebaseConfig";

type TabType = "connections" | "requests" | "sent";

export default function ConnectionsScreen() {
  const { user } = useAuth();
  const { theme } = useTheme();
  const { toast, showSuccess, showError, hideToast } = useToast();

  const [activeTab, setActiveTab] = useState<TabType>("connections");
  const [connections, setConnections] = useState<Connection[]>([]);
  const [pendingRequests, setPendingRequests] = useState<Connection[]>([]);
  const [sentRequests, setSentRequests] = useState<Connection[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [userCode, setUserCode] = useState<string | null>(null);

  const [showAddModal, setShowAddModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchType, setSearchType] = useState<"email" | "code">("email");
  const [searchResult, setSearchResult] = useState<PublicUserInfo | null>(null);
  const [searchAttempted, setSearchAttempted] = useState(false);
  const [searchedSelf, setSearchedSelf] = useState(false);
  const [searching, setSearching] = useState(false);
  const [sending, setSending] = useState(false);

  const [connectionToRemove, setConnectionToRemove] =
    useState<Connection | null>(null);

  const loadData = useCallback(async () => {
    if (!user) return;

    try {
      const [connectionsData, requestsData, sentData] = await Promise.all([
        getConnections(user.uid),
        getPendingRequests(user.uid),
        getSentRequests(user.uid),
      ]);

      setConnections(connectionsData);
      setPendingRequests(requestsData);
      setSentRequests(sentData);
    } catch (error) {
      console.error("Erro ao carregar conexões:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user]);

  useEffect(() => {
    if (!user) return;

    const unsubscribe = subscribeToConnections(user.uid, (allConnections) => {
      const accepted = allConnections.filter((c) => c.status === "accepted");
      const pending = allConnections.filter(
        (c) => c.status === "pending" && !c.notificationSeen
      );
      const sent = allConnections.filter(
        (c) => c.status === "pending" && c.notificationSeen
      );

      setConnections(accepted);
      setPendingRequests(pending);
      setSentRequests(sent);
    });

    return unsubscribe;
  }, [user]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    const ensureUserHasCode = async () => {
      if (!user) return;

      try {
        const userDoc = await getDoc(doc(db, "users", user.uid));

        if (userDoc.exists()) {
          const userData = userDoc.data();

          if (userData.uniqueCode) {
            setUserCode(userData.uniqueCode);
          } else {
            const newCode = generateUniqueCode();
            await updateDoc(doc(db, "users", user.uid), {
              uniqueCode: newCode,
            });
            setUserCode(newCode);
          }
        }
      } catch (error) {
        console.error("Erro ao gerar código:", error);
      }
    };

    ensureUserHasCode();
  }, [user]);

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const handleAccept = async (request: Connection) => {
    if (!user) return;

    setProcessingId(request.id);
    const result = await acceptConnectionRequest(user.uid, request.id);

    if (result.success) {
      showSuccess(
        "Conexão aceita!",
        `Você agora está conectado com ${request.userName}`
      );
      await loadData();
    } else {
      showError("Erro", result.error || "Falha ao aceitar conexão");
    }

    setProcessingId(null);
  };

  const handleReject = async (request: Connection) => {
    if (!user) return;

    setProcessingId(request.id);
    const result = await rejectConnectionRequest(user.uid, request.id);

    if (result.success) {
      showSuccess("Solicitação recusada", "A solicitação foi removida");
      await loadData();
    } else {
      showError("Erro", result.error || "Falha ao recusar");
    }

    setProcessingId(null);
  };

  const confirmRemoveConnection = async () => {
    if (!user || !connectionToRemove) return;

    const result = await removeConnection(user.uid, connectionToRemove.id);

    if (result.success) {
      showSuccess(
        "Conexão removida",
        `Você não está mais conectado com ${connectionToRemove.userName}`
      );
      await loadData();
    } else {
      showError("Erro", result.error || "Falha ao remover conexão");
    }

    setConnectionToRemove(null);
  };

  const handleSearch = async () => {
    if (!searchQuery.trim()) {
      return;
    }

    setSearching(true);
    setSearchResult(null);
    setSearchAttempted(false);
    setSearchedSelf(false);

    try {
      const result =
        searchType === "email"
          ? await searchUserByEmail(searchQuery.trim())
          : await searchUserByCode(searchQuery.trim());

      if (result) {
        if (result.uid === user?.uid) {
          setSearchAttempted(true);
          setSearchedSelf(true);
        } else {
          setSearchResult(result);
          setSearchAttempted(false);
        }
      } else {
        setSearchAttempted(true);
      }
    } catch {
      setSearchAttempted(true);
    } finally {
      setSearching(false);
    }
  };

  const handleSendRequest = async () => {
    if (!user || !searchResult) return;

    setSending(true);

    const result = await sendConnectionRequest({
      fromUserId: user.uid,
      toUserId: searchResult.uid,
      fromUserName: user.displayName || "Usuário",
      fromUserEmail: user.email || "",
      connectionMethod: searchType,
    });

    if (result.success) {
      showSuccess(
        "Solicitação enviada!",
        `Aguarde ${searchResult.displayName} aceitar`
      );
      setShowAddModal(false);
      setSearchQuery("");
      setSearchResult(null);
      await loadData();
    } else {
      showError("Erro", result.error || "Falha ao enviar solicitação");
    }

    setSending(false);
  };

  const renderTabs = () => (
    <View style={styles.tabsContainer}>
      <TouchableOpacity
        style={[
          styles.tab,
          activeTab === "connections" && [
            styles.activeTab,
            { borderBottomColor: theme.primary },
          ],
        ]}
        onPress={() => setActiveTab("connections")}
      >
        <Ionicons
          name="people"
          size={20}
          color={
            activeTab === "connections" ? theme.primary : theme.textSecondary
          }
        />
        <Text
          style={[
            styles.tabText,
            {
              color:
                activeTab === "connections"
                  ? theme.primary
                  : theme.textSecondary,
            },
          ]}
        >
          Conexões
        </Text>
        {connections.length > 0 && (
          <View style={[styles.badge, { backgroundColor: theme.primary }]}>
            <Text style={styles.badgeText}>{connections.length}</Text>
          </View>
        )}
      </TouchableOpacity>

      <TouchableOpacity
        style={[
          styles.tab,
          activeTab === "requests" && [
            styles.activeTab,
            { borderBottomColor: theme.primary },
          ],
        ]}
        onPress={() => setActiveTab("requests")}
      >
        <Ionicons
          name="mail-unread"
          size={20}
          color={activeTab === "requests" ? theme.primary : theme.textSecondary}
        />
        <Text
          style={[
            styles.tabText,
            {
              color:
                activeTab === "requests" ? theme.primary : theme.textSecondary,
            },
          ]}
        >
          Recebidas
        </Text>
        {pendingRequests.length > 0 && (
          <View style={[styles.badge, { backgroundColor: theme.error }]}>
            <Text style={styles.badgeText}>{pendingRequests.length}</Text>
          </View>
        )}
      </TouchableOpacity>

      <TouchableOpacity
        style={[
          styles.tab,
          activeTab === "sent" && [
            styles.activeTab,
            { borderBottomColor: theme.primary },
          ],
        ]}
        onPress={() => setActiveTab("sent")}
      >
        <Ionicons
          name="send"
          size={20}
          color={activeTab === "sent" ? theme.primary : theme.textSecondary}
        />
        <Text
          style={[
            styles.tabText,
            {
              color: activeTab === "sent" ? theme.primary : theme.textSecondary,
            },
          ]}
        >
          Enviadas
        </Text>
        {sentRequests.length > 0 && (
          <View style={[styles.badge, { backgroundColor: theme.warning }]}>
            <Text style={styles.badgeText}>{sentRequests.length}</Text>
          </View>
        )}
      </TouchableOpacity>
    </View>
  );

  const renderContent = () => {
    if (loading) {
      return (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.primary} />
        </View>
      );
    }

    if (activeTab === "connections") {
      if (connections.length === 0) {
        return (
          <EmptyState
            icon="people-outline"
            title="Sem conexões ainda"
            subtitle="Adicione amigos para compartilhar listas e colaborar juntos!"
          />
        );
      }

      return (
        <FlatList
          data={connections}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <ConnectionCard
              connection={item}
              onRemove={() => setConnectionToRemove(item)}
            />
          )}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={theme.primary}
            />
          }
        />
      );
    }

    if (activeTab === "requests") {
      if (pendingRequests.length === 0) {
        return (
          <EmptyState
            icon="mail-outline"
            title="Nenhuma solicitação"
            subtitle="Você não tem solicitações de conexão pendentes"
          />
        );
      }

      return (
        <FlatList
          data={pendingRequests}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <ConnectionRequestCard
              request={item}
              type="received"
              onAccept={() => handleAccept(item)}
              onReject={() => handleReject(item)}
              loading={processingId === item.id}
            />
          )}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={theme.primary}
            />
          }
        />
      );
    }

    if (activeTab === "sent") {
      if (sentRequests.length === 0) {
        return (
          <EmptyState
            icon="send-outline"
            title="Nenhuma solicitação enviada"
            subtitle="As solicitações que você enviar aparecerão aqui"
          />
        );
      }

      return (
        <FlatList
          data={sentRequests}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <ConnectionRequestCard request={item} type="sent" />
          )}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={theme.primary}
            />
          }
        />
      );
    }
  };

  const renderAddModal = () => (
    <Modal
      visible={showAddModal}
      animationType="slide"
      transparent
      onRequestClose={() => setShowAddModal(false)}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity
            style={{ flex: 1 }}
            activeOpacity={1}
            onPress={() => setShowAddModal(false)}
          />
          <View
            style={[styles.modalContent, { backgroundColor: theme.background }]}
          >
            {}
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>
                Adicionar Conexão
              </Text>
              <TouchableOpacity onPress={() => setShowAddModal(false)}>
                <Ionicons name="close" size={28} color={theme.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView
              style={styles.modalBody}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              {}
              <View style={styles.searchTypeContainer}>
                <TouchableOpacity
                  style={[
                    styles.searchTypeButton,
                    searchType === "email" && [
                      styles.activeSearchType,
                      { backgroundColor: theme.primaryLight },
                    ],
                  ]}
                  onPress={() => {
                    setSearchType("email");
                    setSearchQuery("");
                    setSearchResult(null);
                    setSearchAttempted(false);
                    setSearchedSelf(false);
                  }}
                >
                  <Ionicons
                    name="mail"
                    size={20}
                    color={
                      searchType === "email"
                        ? theme.primary
                        : theme.textSecondary
                    }
                  />
                  <Text
                    style={[
                      styles.searchTypeText,
                      {
                        color:
                          searchType === "email"
                            ? theme.primary
                            : theme.textSecondary,
                      },
                    ]}
                  >
                    Email
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.searchTypeButton,
                    searchType === "code" && [
                      styles.activeSearchType,
                      { backgroundColor: theme.primaryLight },
                    ],
                  ]}
                  onPress={() => {
                    setSearchType("code");
                    setSearchQuery("");
                    setSearchResult(null);
                    setSearchAttempted(false);
                    setSearchedSelf(false);
                  }}
                >
                  <Ionicons
                    name="key"
                    size={20}
                    color={
                      searchType === "code"
                        ? theme.primary
                        : theme.textSecondary
                    }
                  />
                  <Text
                    style={[
                      styles.searchTypeText,
                      {
                        color:
                          searchType === "code"
                            ? theme.primary
                            : theme.textSecondary,
                      },
                    ]}
                  >
                    Código
                  </Text>
                </TouchableOpacity>
              </View>

              {}
              <View
                style={[
                  styles.searchContainer,
                  { backgroundColor: theme.backgroundSecondary },
                ]}
              >
                <Ionicons name="search" size={20} color={theme.textSecondary} />
                <TextInput
                  style={[styles.searchInput, { color: theme.text }]}
                  placeholder={
                    searchType === "email"
                      ? "Digite o email..."
                      : "Digite o código (ex: ABC123)"
                  }
                  placeholderTextColor={theme.textSecondary}
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  autoCapitalize={searchType === "code" ? "characters" : "none"}
                  autoCorrect={false}
                />
                {searchQuery.length > 0 && (
                  <TouchableOpacity onPress={() => setSearchQuery("")}>
                    <Ionicons
                      name="close-circle"
                      size={20}
                      color={theme.textSecondary}
                    />
                  </TouchableOpacity>
                )}
              </View>

              <TouchableOpacity
                style={[
                  styles.searchButton,
                  { backgroundColor: theme.primary },
                ]}
                onPress={handleSearch}
                disabled={searching || !searchQuery.trim()}
              >
                {searching ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <>
                    <Ionicons name="search" size={20} color="#FFFFFF" />
                    <Text style={styles.searchButtonText}>Buscar</Text>
                  </>
                )}
              </TouchableOpacity>

              {}
              {searchAttempted && !searchResult && (
                <View style={styles.emptyStateContainer}>
                  <Ionicons
                    name={
                      searchedSelf ? "person-outline" : "person-remove-outline"
                    }
                    size={64}
                    color={theme.textSecondary}
                  />
                  <Text style={[styles.emptyStateTitle, { color: theme.text }]}>
                    {searchedSelf
                      ? "Você não pode se conectar consigo mesmo"
                      : "Nenhum usuário encontrado"}
                  </Text>
                  <Text
                    style={[
                      styles.emptyStateSubtitle,
                      { color: theme.textSecondary },
                    ]}
                  >
                    {searchedSelf
                      ? "Busque por outras pessoas para adicionar às suas conexões"
                      : `Verifique se o ${
                          searchType === "email" ? "email" : "código"
                        } está correto e tente novamente`}
                  </Text>
                </View>
              )}

              {}
              {searchResult && (
                <View
                  style={[
                    styles.resultCard,
                    { backgroundColor: theme.backgroundSecondary },
                  ]}
                >
                  <View style={styles.resultHeader}>
                    <View
                      style={[
                        styles.resultAvatar,
                        { backgroundColor: theme.successLight },
                      ]}
                    >
                      <Ionicons name="person" size={32} color={theme.success} />
                    </View>
                    <View style={styles.resultInfo}>
                      <Text style={[styles.resultName, { color: theme.text }]}>
                        {searchResult.displayName}
                      </Text>
                      {searchType === "email" && (
                        <Text
                          style={[
                            styles.resultEmail,
                            { color: theme.textSecondary },
                          ]}
                        >
                          {searchResult.email}
                        </Text>
                      )}
                      {searchResult.uniqueCode && (
                        <View
                          style={[
                            styles.codeContainer,
                            { backgroundColor: theme.backgroundTertiary },
                          ]}
                        >
                          <Ionicons
                            name="key"
                            size={12}
                            color={theme.primary}
                          />
                          <Text
                            style={[styles.codeText, { color: theme.primary }]}
                          >
                            {searchResult.uniqueCode}
                          </Text>
                        </View>
                      )}
                    </View>
                  </View>

                  <TouchableOpacity
                    style={[
                      styles.sendRequestButton,
                      { backgroundColor: theme.success },
                    ]}
                    onPress={handleSendRequest}
                    disabled={sending}
                  >
                    {sending ? (
                      <ActivityIndicator color="#FFFFFF" />
                    ) : (
                      <>
                        <Ionicons name="person-add" size={20} color="#FFFFFF" />
                        <Text style={styles.sendRequestButtonText}>
                          Enviar Solicitação
                        </Text>
                      </>
                    )}
                  </TouchableOpacity>
                </View>
              )}
            </ScrollView>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );

  return (
    <ScreenContainer
      backgroundColor={theme.background}
      edges={["top", "left", "right"]}
      hideStatusBar={true}
    >
      {}
      <View
        style={[styles.header, { backgroundColor: theme.backgroundSecondary }]}
      >
        <View style={styles.headerTop}>
          <TouchableOpacity
            onPress={() => router.back()}
            style={styles.backButton}
          >
            <Ionicons name="arrow-back" size={24} color={theme.text} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.text }]}>
            Conexões
          </Text>
          <TouchableOpacity
            style={[styles.addButton, { backgroundColor: theme.primary }]}
            onPress={() => setShowAddModal(true)}
          >
            <Ionicons name="person-add" size={20} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
        {renderTabs()}
      </View>

      {}
      {userCode && (
        <View
          style={[styles.codeSection, { backgroundColor: theme.primaryLight }]}
        >
          <View style={styles.codeSectionContent}>
            <Ionicons name="key" size={20} color={theme.primary} />
            <View style={styles.codeTextContainer}>
              <Text style={[styles.codeLabel, { color: theme.textSecondary }]}>
                Seu código para compartilhar:
              </Text>
              <Text style={[styles.codeValue, { color: theme.primary }]}>
                {userCode}
              </Text>
            </View>
          </View>
          <Text style={[styles.codeHint, { color: theme.textSecondary }]}>
            Compartilhe este código com amigos para que eles possam te adicionar
          </Text>
        </View>
      )}

      {}
      <View style={styles.content}>{renderContent()}</View>

      {}
      {renderAddModal()}

      <ConfirmDialog
        visible={!!connectionToRemove}
        title="Remover conexão?"
        message={`Você tem certeza que deseja remover ${connectionToRemove?.userName} das suas conexões? Vocês não poderão mais compartilhar listas.`}
        icon="person-remove"
        iconColor={theme.error}
        confirmText="Remover"
        confirmColor={theme.error}
        cancelText="Cancelar"
        onConfirm={confirmRemoveConnection}
        onCancel={() => setConnectionToRemove(null)}
        danger
      />

      <Toast {...toast} onDismiss={hideToast} />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingTop: 20,
    paddingBottom: 0,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(0,0,0,0.05)",
  },
  headerTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: "center",
    alignItems: "center",
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "bold",
    flex: 1,
    textAlign: "center",
  },
  addButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
  },
  tabsContainer: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "rgba(0,0,0,0.05)",
  },
  tab: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    gap: 6,
    borderBottomWidth: 2,
    borderBottomColor: "transparent",
  },
  activeTab: {
    borderBottomWidth: 2,
  },
  tabText: {
    fontSize: 14,
    fontWeight: "600",
  },
  badge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 6,
  },
  badgeText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "bold",
  },
  content: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  listContent: {
    padding: 20,
    paddingBottom: 100,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
  },
  modalContent: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingBottom: 20,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(0,0,0,0.05)",
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "bold",
  },
  modalBody: {
    padding: 20,
  },
  searchTypeContainer: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 16,
  },
  searchTypeButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    borderRadius: 12,
    gap: 8,
    borderWidth: 1,
    borderColor: "rgba(0,0,0,0.1)",
  },
  activeSearchType: {
    borderColor: "transparent",
  },
  searchTypeText: {
    fontSize: 14,
    fontWeight: "600",
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    gap: 12,
    marginBottom: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
  },
  searchButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 14,
    borderRadius: 12,
    gap: 8,
  },
  searchButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "600",
  },
  resultCard: {
    marginTop: 20,
    borderRadius: 16,
    padding: 16,
  },
  resultHeader: {
    flexDirection: "row",
    marginBottom: 16,
  },
  resultAvatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  resultInfo: {
    flex: 1,
    justifyContent: "center",
  },
  resultName: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 4,
  },
  resultEmail: {
    fontSize: 14,
    marginBottom: 6,
  },
  codeContainer: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    gap: 4,
  },
  codeSection: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    marginHorizontal: 20,
    marginTop: 12,
    marginBottom: 8,
    borderRadius: 12,
  },
  codeSectionContent: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
    gap: 12,
  },
  codeTextContainer: {
    flex: 1,
  },
  codeLabel: {
    fontSize: 12,
    marginBottom: 4,
  },
  codeValue: {
    fontSize: 24,
    fontWeight: "bold",
    letterSpacing: 2,
  },
  codeHint: {
    fontSize: 12,
    fontStyle: "italic",
    lineHeight: 16,
  },
  codeText: {
    fontSize: 12,
    fontWeight: "600",
  },
  sendRequestButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 14,
    borderRadius: 12,
    gap: 8,
  },
  sendRequestButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "600",
  },
  emptyStateContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 40,
    paddingHorizontal: 20,
  },
  emptyStateTitle: {
    fontSize: 18,
    fontWeight: "600",
    marginTop: 16,
    marginBottom: 8,
    textAlign: "center",
  },
  emptyStateSubtitle: {
    fontSize: 14,
    textAlign: "center",
    lineHeight: 20,
  },
});
