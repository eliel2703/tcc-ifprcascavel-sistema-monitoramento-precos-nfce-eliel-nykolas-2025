

import { FontAwesome, Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { useState, useRef } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  TextInput,
  Modal,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import Button from "../../components/ui/Button";
import Divider from "../../components/ui/Divider";
import Input from "../../components/ui/Input";
import LinkText from "../../components/ui/LinkText";
import Logo from "../../components/ui/Logo";
import ScreenContainer from "../../components/ui/ScreenContainer";
import Toast from "../../components/ui/Toast";
import { useTheme } from "../../context/ThemeContext";
import { useToast } from "../../hooks/useToast";
import { signIn, resetPassword } from "../../services/authService";
import {
  signInWithGoogle,
  isRunningInExpoGo,
} from "../../services/googleAuthService";

export default function LoginScreen() {
  const { theme, isDark } = useTheme();
  const [formData, setFormData] = useState({
    email: "",
    senha: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const { toast, showSuccess, showError, hideToast } = useToast();

  const [showResetModal, setShowResetModal] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [resetting, setResetting] = useState(false);

  const passwordInputRef = useRef<TextInput>(null);

  const handleInputChange = (field: string, value: string) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const validateForm = () => {
    if (!formData.email.trim()) {
      showError("Erro", "Por favor, digite seu email");
      return false;
    }
    if (!formData.senha.trim()) {
      showError("Erro", "Por favor, digite sua senha");
      return false;
    }
    if (!formData.email.includes("@")) {
      showError("Erro", "Por favor, digite um email válido");
      return false;
    }
    return true;
  };

  const handleLogin = async () => {
    if (!validateForm()) return;

    setLoading(true);
    try {
      const result = await signIn(formData.email.trim(), formData.senha);

      if (result.success) {
        showSuccess("Login bem-sucedido!", "Bem-vindo de volta");
        setTimeout(() => {
          router.replace("/(tabs)/homeScreen");
        }, 1500);
      } else {
        showError(
          "Erro de Login",
          result.error || "Falha ao fazer login. Verifique suas credenciais."
        );
      }
    } catch {
      showError("Erro", "Ocorreu um erro inesperado. Tente novamente.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    try {
      setLoading(true);

      const result = await signInWithGoogle();

      if (result.success) {
        const message = result.isNewUser
          ? "Cadastro bem-sucedido!"
          : "Bem-vindo de volta!";
        const subtitle = result.isNewUser
          ? "Sua conta foi criada"
          : "Login realizado com sucesso";
        showSuccess(message, subtitle);
        setTimeout(() => {
          router.replace("/(tabs)/homeScreen");
        }, 1500);
      } else {
        if (result.error !== "Login cancelado") {
          showError("Erro", result.error || "Falha no login com Google");
        }
      }
    } catch (error: any) {
      console.error("🔴 Erro no handleGoogleLogin:", error);
      showError("Erro", "Ocorreu um erro ao fazer login com Google");
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterNavigation = () => {
    router.push("/(auth)/signupScreen");
  };

  const handleForgotPassword = () => {
    setResetEmail(formData.email);
    setShowResetModal(true);
  };

  const handleSendResetEmail = async () => {
    if (!resetEmail.trim()) {
      showError("Erro", "Por favor, digite seu email");
      return;
    }

    try {
      setResetting(true);
      const result = await resetPassword(resetEmail.trim().toLowerCase());

      if (result.success) {
        showSuccess(
          "Email Enviado!",
          result.message || "Verifique sua caixa de entrada"
        );
        setShowResetModal(false);
        setResetEmail("");
      } else {
        showError("Erro", result.error || "Não foi possível enviar o email");
      }
    } catch {
      showError("Erro", "Ocorreu um erro inesperado. Tente novamente.");
    } finally {
      setResetting(false);
    }
  };

  return (
    <ScreenContainer
      backgroundColor={theme.background}
      statusBarStyle={theme.statusBar}
      edges={["top", "right", "left"]}
      hideStatusBar={true}
    >
      {}
      <View
        style={[styles.backgroundFill, { backgroundColor: theme.background }]}
      />

      {}
      <LinearGradient
        colors={
          isDark
            ? [theme.background, theme.primary + "15", theme.background]
            : [theme.background, theme.primaryLight, theme.background]
        }
        style={styles.gradientBackground}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      />

      {}
      <Toast {...toast} onDismiss={hideToast} />

      {}
      <TouchableOpacity
        style={[
          styles.backButton,
          { backgroundColor: theme.backgroundSecondary + "80" },
        ]}
        onPress={() => router.back()}
      >
        <Ionicons name="arrow-back" size={24} color={theme.text} />
      </TouchableOpacity>

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.keyboardAvoidingView}
        keyboardVerticalOffset={0}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.header}>
            <Logo size="large" color={isDark ? "white" : "black"} />
            <Text
              style={[styles.welcomeText, { color: theme.text }]}
              numberOfLines={2}
              ellipsizeMode="tail"
            >
              Bem-vindo de volta!
            </Text>
            <Text
              style={[styles.subtitleText, { color: theme.textSecondary }]}
              numberOfLines={2}
              ellipsizeMode="tail"
            >
              Entre para continuar gerenciando seus gastos
            </Text>
          </View>

          <View style={styles.formContainer}>
            <Input
              ref={null}
              placeholder="Email"
              value={formData.email}
              onChangeText={(value) => handleInputChange("email", value)}
              keyboardType="email-address"
              autoCapitalize="none"
              editable={!loading}
              returnKeyType="next"
              onSubmitEditing={() => passwordInputRef.current?.focus()}
              blurOnSubmit={false}
            />

            <Input
              ref={passwordInputRef}
              placeholder="Senha"
              value={formData.senha}
              onChangeText={(value) => handleInputChange("senha", value)}
              isPassword
              showPassword={showPassword}
              onTogglePassword={() => setShowPassword(!showPassword)}
              autoCapitalize="none"
              editable={!loading}
              returnKeyType="go"
              onSubmitEditing={handleLogin}
            />

            <TouchableOpacity
              style={styles.forgotPassword}
              onPress={handleForgotPassword}
              disabled={loading}
            >
              <Text
                style={[styles.forgotPasswordText, { color: theme.primary }]}
              >
                Esqueceu a senha?
              </Text>
            </TouchableOpacity>

            <Button
              title="Login"
              onPress={handleLogin}
              loading={loading}
              disabled={loading}
              style={styles.loginButton}
            />

            {}
            {!isRunningInExpoGo && (
              <>
                <Divider text="Realize Login por outras plataformas" />

                <View style={styles.socialButtonsContainer}>
                  <Button
                    title="Google"
                    onPress={handleGoogleLogin}
                    variant="social-google"
                    disabled={loading}
                    icon={
                      <FontAwesome name="google" size={18} color="#EF4444" />
                    }
                  />
                </View>
              </>
            )}

            <LinkText
              text="Não tem uma conta ainda? "
              linkText="Registrar agora"
              onPress={handleRegisterNavigation}
              disabled={loading}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {}
      <Modal
        visible={showResetModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowResetModal(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={{ flex: 1 }}
        >
          <View style={styles.resetModalOverlay}>
            <TouchableOpacity
              style={{ flex: 1 }}
              activeOpacity={1}
              onPress={() => setShowResetModal(false)}
            />
            <View
              style={[
                styles.resetModalContent,
                { backgroundColor: theme.background },
              ]}
            >
              <View style={styles.resetModalHandle}>
                <View
                  style={[
                    styles.resetModalHandleBar,
                    { backgroundColor: theme.border },
                  ]}
                />
              </View>

              <View style={styles.resetModalHeader}>
                <Ionicons name="mail-outline" size={40} color={theme.primary} />
                <Text style={[styles.resetModalTitle, { color: theme.text }]}>
                  Recuperar Senha
                </Text>
                <Text
                  style={[
                    styles.resetModalSubtitle,
                    { color: theme.textSecondary },
                  ]}
                >
                  Digite seu email para receber instruções de recuperação
                </Text>
              </View>

              <View style={styles.resetModalInputContainer}>
                <Input
                  ref={null}
                  placeholder="Digite seu email"
                  value={resetEmail}
                  onChangeText={setResetEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  editable={!resetting}
                  returnKeyType="send"
                  onSubmitEditing={handleSendResetEmail}
                />
              </View>

              <View style={styles.resetModalButtons}>
                <TouchableOpacity
                  style={[
                    styles.resetModalButton,
                    styles.resetModalButtonCancel,
                    { backgroundColor: theme.backgroundSecondary },
                  ]}
                  onPress={() => setShowResetModal(false)}
                  disabled={resetting}
                >
                  <Text
                    style={[
                      styles.resetModalButtonText,
                      { color: theme.textSecondary },
                    ]}
                  >
                    Cancelar
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.resetModalButton,
                    styles.resetModalButtonSend,
                    {
                      backgroundColor: resetting
                        ? theme.textSecondary
                        : theme.primary,
                    },
                  ]}
                  onPress={handleSendResetEmail}
                  disabled={resetting}
                >
                  <Text
                    style={[styles.resetModalButtonText, { color: "#FFFFFF" }]}
                  >
                    {resetting ? "Enviando..." : "Enviar"}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </ScreenContainer>
  );
}
const styles = StyleSheet.create({
  backgroundFill: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  gradientBackground: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
  backButton: {
    position: "absolute",
    top: 50,
    left: 20,
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: "center",
    alignItems: "center",
    zIndex: 10,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  keyboardAvoidingView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 30,
    paddingVertical: 20,
    alignItems: "center",
  },
  header: {
    alignItems: "center",
    marginBottom: 40,
    width: "100%",
    maxWidth: 500,
  },
  welcomeText: {
    fontSize: 24,
    fontWeight: "700",
    marginTop: 24,
    textAlign: "center",
  },
  subtitleText: {
    fontSize: 15,
    marginTop: 8,
    textAlign: "center",
  },
  formContainer: {
    width: "100%",
    maxWidth: 500,
    alignSelf: "center",
  },
  forgotPassword: {
    alignSelf: "stretch",
    marginBottom: 20,
  },
  forgotPasswordText: {
    fontSize: 14,
    textAlign: "right",
  },
  loginButton: {
    marginBottom: 40,
    width: "100%",
  },
  socialButtonsContainer: {
    width: "100%",
    gap: 12,
    marginBottom: 40,
  },
  resetModalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.4)",
    justifyContent: "flex-end",
    alignItems: "center",
  },
  resetModalContent: {
    width: "100%",
    maxWidth: 500,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 24,
    paddingTop: 8,
    paddingBottom: Platform.OS === "ios" ? 40 : 24,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: -4,
    },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 10,
  },
  resetModalHandle: {
    alignItems: "center",
    paddingVertical: 8,
  },
  resetModalHandleBar: {
    width: 40,
    height: 4,
    borderRadius: 2,
  },
  resetModalHeader: {
    alignItems: "center",
    marginBottom: 20,
    marginTop: 8,
  },
  resetModalTitle: {
    fontSize: 24,
    fontWeight: "700",
    marginTop: 16,
    textAlign: "center",
  },
  resetModalSubtitle: {
    fontSize: 14,
    marginTop: 8,
    textAlign: "center",
    lineHeight: 20,
  },
  resetModalInputContainer: {
    marginBottom: 16,
  },
  resetModalButtons: {
    flexDirection: "row",
    gap: 12,
    marginTop: 8,
  },
  resetModalButton: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  resetModalButtonCancel: {},
  resetModalButtonSend: {},
  resetModalButtonText: {
    fontSize: 16,
    fontWeight: "600",
  },
});
