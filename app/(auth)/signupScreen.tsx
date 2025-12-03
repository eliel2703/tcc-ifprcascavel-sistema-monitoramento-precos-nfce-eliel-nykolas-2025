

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
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import Button from "../../components/ui/Button";
import Divider from "../../components/ui/Divider";
import Input from "../../components/ui/Input";
import LinkText from "../../components/ui/LinkText";
import Logo from "../../components/ui/Logo";
import PasswordMatchIndicator from "../../components/ui/PasswordMatchIndicator";
import PasswordStrengthIndicator from "../../components/ui/PasswordStrengthIndicator";
import ScreenContainer from "../../components/ui/ScreenContainer";
import Toast from "../../components/ui/Toast";
import { useTheme } from "../../context/ThemeContext";
import { useToast } from "../../hooks/useToast";
import { signUp } from "../../services/authService";
import {
  signInWithGoogle,
  isRunningInExpoGo,
} from "../../services/googleAuthService";

export default function SignUpScreen() {
  const { theme, isDark } = useTheme();
  const [formData, setFormData] = useState({
    nome: "",
    email: "",
    senha: "",
    confirmeSenha: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const { toast, showSuccess, showError, hideToast } = useToast();

  const emailInputRef = useRef<TextInput>(null);
  const passwordInputRef = useRef<TextInput>(null);
  const confirmPasswordInputRef = useRef<TextInput>(null);

  const handleInputChange = (field: string, value: string) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const validateForm = () => {
    if (!formData.nome.trim()) {
      showError("Erro", "Por favor, digite seu nome");
      return false;
    }
    if (!formData.email.trim()) {
      showError("Erro", "Por favor, digite seu email");
      return false;
    }
    if (!formData.senha.trim()) {
      showError("Erro", "Por favor, digite sua senha");
      return false;
    }
    if (!formData.confirmeSenha.trim()) {
      showError("Erro", "Por favor, confirme sua senha");
      return false;
    }

    if (formData.nome.trim().length < 2) {
      showError("Erro", "Nome deve ter pelo menos 2 caracteres");
      return false;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email.trim())) {
      showError("Erro", "Por favor, digite um email válido");
      return false;
    }

    if (formData.senha.length < 6) {
      showError("Erro", "A senha deve ter pelo menos 6 caracteres");
      return false;
    }

    if (formData.senha !== formData.confirmeSenha) {
      showError("Erro", "As senhas não coincidem");
      return false;
    }

    return true;
  };

  const handleSignUp = async () => {
    if (!validateForm()) return;

    setLoading(true);
    try {
      const result = await signUp(
        formData.email.trim().toLowerCase(),
        formData.senha,
        formData.nome.trim()
      );

      if (result.success) {
        showSuccess("Conta Criada!", result.message);

        setTimeout(() => {
          setFormData({
            nome: "",
            email: "",
            senha: "",
            confirmeSenha: "",
          });
          router.replace("/(tabs)/homeScreen");
        }, 1500);
      } else {
        showError("Erro no Cadastro", result.error);
      }
    } catch (error) {
      console.error("Signup error:", error);
      showError("Erro", "Ocorreu um erro inesperado. Tente novamente.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignUp = async () => {
    try {
      setLoading(true);

      const result = await signInWithGoogle();

      if (result.success) {
        const message = result.isNewUser
          ? "Cadastro bem-sucedido!"
          : "Bem-vindo de volta!";
        const subtitle = result.isNewUser
          ? "Sua conta foi criada"
          : "Você já possui uma conta";
        showSuccess(message, subtitle);
        setTimeout(() => {
          router.replace("/(tabs)/homeScreen");
        }, 1500);
      } else {
        if (result.error !== "Login cancelado") {
          showError("Erro", result.error || "Falha no cadastro com Google");
        }
      }
    } catch (error: any) {
      console.error("Google sign-up error:", error);
      showError("Erro", "Ocorreu um erro ao fazer cadastro com Google");
    } finally {
      setLoading(false);
    }
  };

  const handleLoginNavigation = () => {
    router.push("/(auth)/loginScreen");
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
          overScrollMode="never"
        >
          <View style={styles.header}>
            <Logo size="large" color={isDark ? "white" : "black"} />
            <Text
              style={[styles.welcomeText, { color: theme.text }]}
              numberOfLines={2}
              ellipsizeMode="tail"
            >
              Crie sua conta
            </Text>
            <Text
              style={[styles.subtitleText, { color: theme.textSecondary }]}
              numberOfLines={2}
              ellipsizeMode="tail"
            >
              Comece a organizar suas compras hoje
            </Text>
          </View>

          <View style={styles.formContainer}>
            <Input
              ref={null}
              placeholder="Nome completo"
              value={formData.nome}
              onChangeText={(value) => handleInputChange("nome", value)}
              autoCapitalize="words"
              editable={!loading}
              returnKeyType="next"
              onSubmitEditing={() => emailInputRef.current?.focus()}
              blurOnSubmit={false}
            />

            <Input
              ref={emailInputRef}
              placeholder="E-mail"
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
              returnKeyType="next"
              onSubmitEditing={() => confirmPasswordInputRef.current?.focus()}
              blurOnSubmit={false}
            />

            <PasswordStrengthIndicator password={formData.senha} />

            <Input
              ref={confirmPasswordInputRef}
              placeholder="Confirme a senha"
              value={formData.confirmeSenha}
              onChangeText={(value) =>
                handleInputChange("confirmeSenha", value)
              }
              isPassword
              showPassword={showConfirmPassword}
              onTogglePassword={() =>
                setShowConfirmPassword(!showConfirmPassword)
              }
              autoCapitalize="none"
              editable={!loading}
              returnKeyType="go"
              onSubmitEditing={handleSignUp}
            />

            <PasswordMatchIndicator
              password={formData.senha}
              confirmPassword={formData.confirmeSenha}
            />

            <Button
              title="Criar Conta"
              onPress={handleSignUp}
              loading={loading}
              disabled={loading}
              style={styles.registerButton}
            />

            <Text style={[styles.termsText, { color: theme.textSecondary }]}>
              Ao criar uma conta, você concorda com nossos{" "}
              <Text style={[styles.linkText, { color: theme.primary }]}>
                Termos de Uso
              </Text>{" "}
              e{" "}
              <Text style={[styles.linkText, { color: theme.primary }]}>
                Política de Privacidade
              </Text>
            </Text>

            {}
            {!isRunningInExpoGo && (
              <>
                <Divider text="Ou cadastre-se com" />

                <View style={styles.socialButtonsContainer}>
                  <Button
                    title="Google"
                    onPress={handleGoogleSignUp}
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
              text="Já tem uma conta? "
              linkText="Fazer Login"
              onPress={handleLoginNavigation}
              disabled={loading}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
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
    paddingVertical: 40,
    alignItems: "center",
  },
  header: {
    alignItems: "center",
    marginBottom: 32,
    width: "100%",
    maxWidth: 500,
  },
  welcomeText: {
    fontSize: 24,
    fontWeight: "700",
    marginTop: 16,
    textAlign: "center",
  },
  subtitleText: {
    fontSize: 15,
    marginTop: 6,
    textAlign: "center",
  },
  formContainer: {
    width: "100%",
    maxWidth: 500,
    gap: 0,
    alignSelf: "center",
  },
  registerButton: {
    marginTop: 8,
    marginBottom: 16,
    width: "100%",
  },
  termsText: {
    fontSize: 12,
    textAlign: "center",
    marginBottom: 24,
    lineHeight: 16,
  },
  linkText: {
    fontWeight: "500",
  },
  socialButtonsContainer: {
    width: "100%",
    gap: 12,
    marginBottom: 32,
  },
});
