

import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import Button from "../../components/ui/Button";
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import Logo from "../../components/ui/Logo";
import ScreenContainer from "../../components/ui/ScreenContainer";
import ThemeSelector from "../../components/ui/ThemeSelector";
import Toast from "../../components/ui/Toast";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import { useUserStats } from "../../hooks/useUserStats";
import { useToast } from "../../hooks/useToast";
import { useConnectionNotifications } from "../../hooks/useConnectionNotifications";
import {
  logOut,
  updateUserProfile,
  resetPassword,
} from "../../services/authService";
import { statsService } from "../../services/statsService";
import Constants from "expo-constants";
const appVersion = Constants.expoConfig?.version;

interface SettingItemProps {
  icon: string;
  title: string;
  subtitle?: string;
  onPress?: () => void;
  showArrow?: boolean;
  rightComponent?: React.ReactNode;
  hideBorder?: boolean;
}

function SettingItem({
  icon,
  title,
  subtitle,
  onPress,
  showArrow = true,
  rightComponent,
  hideBorder = false,
}: SettingItemProps) {
  const { theme } = useTheme();

  return (
    <TouchableOpacity
      style={[
        styles.settingItem,
        { borderBottomColor: theme.border },
        hideBorder && { borderBottomWidth: 0 },
      ]}
      onPress={onPress}
      activeOpacity={0.7}
      disabled={!onPress}
    >
      <View style={styles.settingLeft}>
        <View
          style={[styles.settingIcon, { backgroundColor: theme.primaryLight }]}
        >
          <Ionicons name={icon as any} size={20} color={theme.primary} />
        </View>
        <View style={styles.settingText}>
          <Text style={[styles.settingTitle, { color: theme.text }]}>
            {title}
          </Text>
          {subtitle && (
            <Text
              style={[styles.settingSubtitle, { color: theme.textSecondary }]}
            >
              {subtitle}
            </Text>
          )}
        </View>
      </View>
      <View style={styles.settingRight}>
        {rightComponent}
        {showArrow && !rightComponent && (
          <Ionicons
            name="chevron-forward"
            size={20}
            color={theme.textSecondary}
          />
        )}
      </View>
    </TouchableOpacity>
  );
}

export default function ProfileScreen() {
  const { user, userData } = useAuth();
  const { theme, isDark } = useTheme();
  const { userStats, refreshStats } = useUserStats();
  const { toast, showSuccess, showError, hideToast } = useToast();
  const { pendingCount } = useConnectionNotifications();

  const [refreshing, setRefreshing] = useState(false);

  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [showChangePasswordDialog, setShowChangePasswordDialog] =
    useState(false);

  const [showEditProfileModal, setShowEditProfileModal] = useState(false);
  const [editName, setEditName] = useState(userData?.displayName || "");
  const [saving, setSaving] = useState(false);

  const onRefresh = async () => {
    setRefreshing(true);
    await refreshStats();
    setRefreshing(false);
  };

  const handleEditProfile = () => {
    setEditName(userData?.displayName || "");
    setShowEditProfileModal(true);
  };

  const handleSaveProfile = async () => {
    if (!user || !editName.trim()) {
      showError("Erro", "Por favor, preencha todos os campos");
      return;
    }

    try {
      setSaving(true);
      const result = await updateUserProfile(user.uid, editName.trim(), user);

      if (result.success) {
        showSuccess(
          "Perfil atualizado!",
          result.message || "Suas alterações foram salvas"
        );
        setShowEditProfileModal(false);
        await refreshStats();
      } else {
        showError(
          "Erro",
          result.error || "Não foi possível atualizar o perfil"
        );
      }
    } catch {
      showError("Erro", "Ocorreu um erro inesperado");
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = () => {
    setShowChangePasswordDialog(true);
  };

  const confirmChangePassword = async () => {
    setShowChangePasswordDialog(false);

    if (!user?.email) {
      showError("Erro", "Email do usuário não encontrado");
      return;
    }

    try {
      const result = await resetPassword(user.email);
      if (result.success) {
        showSuccess(
          "Email enviado!",
          "Verifique seu email para redefinir sua senha"
        );
      } else {
        showError(
          "Erro",
          result.error || "Não foi possível enviar o email de recuperação"
        );
      }
    } catch {
      showError("Erro", "Ocorreu um erro inesperado");
    }
  };

  const handleSupport = () => {
    router.push("../contactScreen");
  };

  const handleAbout = () => {
    router.push("../aboutScreen");
  };

  const handleLogout = () => {
    setShowLogoutConfirm(true);
  };

  const confirmLogout = async () => {
    setShowLogoutConfirm(false);
    try {
      const result = await logOut();
      if (result.success) {
        showSuccess("Logout realizado com sucesso!");
        setTimeout(() => {
          router.replace("/(auth)/startScreen");
        }, 1000);
      } else {
        showError(result.error || "Erro ao fazer logout");
      }
    } catch {
      showError("Ocorreu um erro inesperado");
    }
  };

  return (
    <ScreenContainer
      backgroundColor={theme.background}
      statusBarStyle={theme.statusBar}
      hideStatusBar={true}
    >
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {}
        <View
          style={[
            styles.header,
            { backgroundColor: theme.backgroundSecondary },
          ]}
        >
          <View style={styles.userInfo}>
            <View
              style={[styles.avatar, { backgroundColor: theme.primaryLight }]}
            >
              <Ionicons name="person" size={40} color={theme.primary} />
            </View>
            <View style={styles.userDetails}>
              <Text style={[styles.userName, { color: theme.text }]}>
                {user?.displayName || "Usuário"}
              </Text>
              <Text style={[styles.userEmail, { color: theme.textSecondary }]}>
                {user?.email}
              </Text>
              <View
                style={[
                  styles.userStats,
                  { backgroundColor: theme.primaryLight },
                ]}
              >
                <Text style={[styles.statsText, { color: theme.primary }]}>
                  {userStats?.totalProducts || userData?.stats?.totalScans || 0}{" "}
                  produtos • {userStats?.totalInvoices || 0} notas •{" "}
                  {userStats?.totalLists || userData?.stats?.totalLists || 0}{" "}
                  listas
                </Text>
                {userStats && (
                  <Text
                    style={[
                      styles.extraStatsText,
                      { color: theme.textSecondary },
                    ]}
                  >
                    Economizou: R${" "}
                    {statsService.formatCurrencyValue(userStats.totalSavings)} •
                    Gastou: R${" "}
                    {statsService.formatCurrencyValue(userStats.totalSpent)}
                  </Text>
                )}
              </View>
            </View>
          </View>
          <TouchableOpacity
            style={[styles.editButton, { backgroundColor: theme.primaryLight }]}
            onPress={handleEditProfile}
          >
            <Ionicons name="pencil" size={18} color={theme.primary} />
          </TouchableOpacity>
        </View>

        {}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>
            Conta
          </Text>
          <View
            style={[
              styles.settingsCard,
              { backgroundColor: theme.backgroundSecondary },
            ]}
          >
            <SettingItem
              icon="person-outline"
              title="Editar Perfil"
              subtitle="Nome"
              onPress={handleEditProfile}
            />
            <SettingItem
              icon="lock-closed-outline"
              title="Alterar Senha"
              subtitle="Atualize sua senha de acesso"
              onPress={handleChangePassword}
              hideBorder={true}
            />
          </View>
        </View>

        {}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>
            Social
          </Text>
          <View
            style={[
              styles.settingsCard,
              { backgroundColor: theme.backgroundSecondary },
            ]}
          >
            <SettingItem
              icon="people-outline"
              title="Conexões"
              subtitle="Gerencie suas conexões e compartilhe listas"
              onPress={() => router.push("../connectionsScreen")}
              rightComponent={
                pendingCount > 0 ? (
                  <View
                    style={[
                      styles.connectionsBadge,
                      { backgroundColor: theme.error },
                    ]}
                  >
                    <Text style={styles.connectionsBadgeText}>
                      {pendingCount > 9 ? "9+" : pendingCount}
                    </Text>
                  </View>
                ) : null
              }
              hideBorder={true}
            />
          </View>
        </View>

        {}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>
            Configurações do App
          </Text>
          <ThemeSelector />
        </View>

        {}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>
            Suporte e Informações
          </Text>
          <View
            style={[
              styles.settingsCard,
              { backgroundColor: theme.backgroundSecondary },
            ]}
          >
            <SettingItem
              icon="mail-outline"
              title="Contato"
              subtitle="Entre em contato conoscos"
              onPress={handleSupport}
            />
            <SettingItem
              icon="information-circle-outline"
              title="Sobre o App"
              subtitle="Versão e informações legais"
              onPress={handleAbout}
              hideBorder={true}
            />
          </View>
        </View>

        {}
        <View style={[styles.section, { alignItems: "center" }]}>
          <Button
            title="Sair da Conta"
            onPress={handleLogout}
            variant="secondary"
            style={{
              backgroundColor: theme.backgroundSecondary,
              borderWidth: 2,
              borderColor: theme.error,
              borderRadius: 12,
              paddingVertical: 16,
            }}
            textStyle={{ color: theme.error, fontWeight: "600", fontSize: 16 }}
          />
        </View>

        {}
        <View style={styles.footer}>
          <Logo
            variant="icon"
            color={isDark ? "white" : "black"}
            size="small"
          />
          <Text style={[styles.versionText, { color: theme.textSecondary }]}>
            GenTracker {appVersion}
          </Text>
        </View>
      </ScrollView>

      {}
      <ConfirmDialog
        visible={showLogoutConfirm}
        title="Sair da conta?"
        message="Você será desconectado do aplicativo. Suas listas e dados permanecerão salvos."
        icon="log-out-outline"
        iconColor="#E74C3C"
        confirmText="Sair"
        confirmColor="#E74C3C"
        cancelText="Cancelar"
        onConfirm={confirmLogout}
        onCancel={() => setShowLogoutConfirm(false)}
        danger
      />

      {}
      <Toast
        visible={toast.visible}
        type={toast.type}
        message={toast.message}
        description={toast.description}
        onDismiss={hideToast}
      />

      {}
      <Modal
        visible={showEditProfileModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowEditProfileModal(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={{ flex: 1 }}
        >
          <TouchableOpacity
            style={styles.editModalOverlay}
            activeOpacity={1}
            onPress={() => setShowEditProfileModal(false)}
          >
            <View
              style={[
                styles.editModalContent,
                { backgroundColor: theme.background },
              ]}
              onStartShouldSetResponder={() => true}
            >
              <View style={styles.editModalHandle}>
                <View
                  style={[
                    styles.editModalHandleBar,
                    { backgroundColor: theme.border },
                  ]}
                />
              </View>

              <View style={styles.editModalHeader}>
                <Ionicons
                  name="person-circle-outline"
                  size={40}
                  color={theme.primary}
                />
                <Text style={[styles.editModalTitle, { color: theme.text }]}>
                  Editar Perfil
                </Text>
                <Text
                  style={[
                    styles.editModalSubtitle,
                    { color: theme.textSecondary },
                  ]}
                >
                  Atualize suas informações pessoais
                </Text>
              </View>

              <View style={styles.editModalInputContainer}>
                <Text
                  style={[
                    styles.editModalLabel,
                    { color: theme.textSecondary },
                  ]}
                >
                  Nome Completo
                </Text>
                <TextInput
                  style={[
                    styles.editModalInput,
                    {
                      backgroundColor: theme.backgroundSecondary,
                      color: theme.text,
                      borderColor: theme.border,
                    },
                  ]}
                  placeholder="Digite seu nome"
                  placeholderTextColor={theme.textTertiary}
                  value={editName}
                  onChangeText={setEditName}
                  editable={!saving}
                  autoCapitalize="words"
                />
              </View>

              <View style={styles.editModalInputContainer}>
                <Text
                  style={[
                    styles.editModalLabel,
                    { color: theme.textSecondary },
                  ]}
                >
                  Email
                </Text>
                <TextInput
                  style={[
                    styles.editModalInput,
                    styles.editModalInputDisabled,
                    {
                      backgroundColor: theme.backgroundTertiary,
                      color: theme.textSecondary,
                      borderColor: theme.border,
                    },
                  ]}
                  value={user?.email || ""}
                  editable={false}
                />
                <Text
                  style={[styles.editModalHint, { color: theme.textTertiary }]}
                >
                  O email não pode ser alterado
                </Text>
              </View>

              <View style={styles.editModalButtons}>
                <TouchableOpacity
                  style={[
                    styles.editModalButton,
                    styles.editModalButtonCancel,
                    { backgroundColor: theme.backgroundSecondary },
                  ]}
                  onPress={() => setShowEditProfileModal(false)}
                  disabled={saving}
                >
                  <Text
                    style={[
                      styles.editModalButtonText,
                      { color: theme.textSecondary },
                    ]}
                  >
                    Cancelar
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.editModalButton,
                    styles.editModalButtonSave,
                    {
                      backgroundColor: saving
                        ? theme.textSecondary
                        : theme.primary,
                    },
                  ]}
                  onPress={handleSaveProfile}
                  disabled={saving}
                >
                  <Text
                    style={[styles.editModalButtonText, { color: "#FFFFFF" }]}
                  >
                    {saving ? "Salvando..." : "Salvar"}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </TouchableOpacity>
        </KeyboardAvoidingView>
      </Modal>

      <ConfirmDialog
        visible={showChangePasswordDialog}
        title="Alterar Senha"
        message={`Enviaremos um email para ${user?.email} com instruções para redefinir sua senha. Deseja continuar?`}
        icon="lock-closed"
        iconColor={theme.primary}
        confirmText="Enviar Email"
        confirmColor={theme.primary}
        cancelText="Cancelar"
        onConfirm={confirmChangePassword}
        onCancel={() => setShowChangePasswordDialog(false)}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 120,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 20,
    marginHorizontal: 20,
    marginTop: 20,
    borderRadius: 16,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  userInfo: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 16,
  },
  userDetails: {
    flex: 1,
  },
  userName: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 4,
  },
  userEmail: {
    fontSize: 14,
    marginBottom: 6,
  },
  userStats: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    alignSelf: "flex-start",
  },
  statsText: {
    fontSize: 12,
    fontWeight: "500",
  },
  extraStatsText: {
    fontSize: 11,
    marginTop: 2,
  },
  editButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: "center",
    alignItems: "center",
  },
  section: {
    marginTop: 20,
    paddingHorizontal: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 12,
    marginLeft: 4,
  },
  dangerTitle: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 12,
    marginLeft: 4,
  },
  settingsCard: {
    borderRadius: 16,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  dangerCard: {
    borderRadius: 16,
    borderWidth: 1,
    shadowColor: "#E74C3C",
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 1,
  },
  settingItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
  },
  settingLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  settingIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  settingText: {
    flex: 1,
  },
  settingTitle: {
    fontSize: 16,
    fontWeight: "500",
    marginBottom: 2,
  },
  settingSubtitle: {
    fontSize: 13,
    lineHeight: 18,
  },
  settingRight: {
    flexDirection: "row",
    alignItems: "center",
  },
  connectionsBadge: {
    minWidth: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 8,
    marginRight: 8,
  },
  connectionsBadgeText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "600",
  },
  logoutButton: {
    borderWidth: 2,
  },
  logoutButtonText: {},
  footer: {
    alignItems: "center",
    paddingVertical: 30,
    paddingHorizontal: 20,
  },
  versionText: {
    fontSize: 12,
    marginTop: 8,
  },
  editModalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.4)",
    justifyContent: "flex-end",
  },
  editModalContent: {
    width: "100%",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 24,
    paddingTop: 8,
    paddingBottom: Platform.OS === "ios" ? 40 : 24,
    maxHeight: "90%",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: -4,
    },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 10,
  },
  editModalHandle: {
    alignItems: "center",
    paddingVertical: 8,
  },
  editModalHandleBar: {
    width: 40,
    height: 4,
    borderRadius: 2,
  },
  editModalHeader: {
    alignItems: "center",
    marginBottom: 24,
    marginTop: 8,
  },
  editModalTitle: {
    fontSize: 24,
    fontWeight: "700",
    marginTop: 16,
    textAlign: "center",
  },
  editModalSubtitle: {
    fontSize: 14,
    marginTop: 8,
    textAlign: "center",
    lineHeight: 20,
  },
  editModalInputContainer: {
    marginBottom: 20,
  },
  editModalLabel: {
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 8,
  },
  editModalInput: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
  },
  editModalInputDisabled: {
    opacity: 0.6,
  },
  editModalHint: {
    fontSize: 12,
    marginTop: 6,
  },
  editModalButtons: {
    flexDirection: "row",
    gap: 12,
    marginTop: 8,
  },
  editModalButton: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  editModalButtonCancel: {},
  editModalButtonSave: {},
  editModalButtonText: {
    fontSize: 16,
    fontWeight: "600",
  },
});
