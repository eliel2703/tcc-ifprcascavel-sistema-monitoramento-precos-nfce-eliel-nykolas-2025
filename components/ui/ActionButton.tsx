"use client";

import { Ionicons } from "@expo/vector-icons";
import React from "react";
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useTheme } from "../../context/ThemeContext";
import { useActionLock } from "../../hooks/useActionLock";

interface ActionButtonProps {
  title: string;
  onPress: () => Promise<void>;
  variant?: "primary" | "secondary" | "danger";
  icon?: string;
  disabled?: boolean;
  cooldownMs?: number;
  actionName?: string;
  showCooldownTimer?: boolean;
}

export default function ActionButton({
  title,
  onPress,
  variant = "primary",
  icon,
  disabled = false,
  cooldownMs = 2000,
  actionName,
  showCooldownTimer = true,
}: ActionButtonProps) {
  const { theme } = useTheme();
  const {
    executeAction,
    isLocked,
    isLoading,
    getRemainingCooldown,
    canExecute,
  } = useActionLock({
    cooldownMs,
    showFeedback: true,
  });

  const [cooldownTime, setCooldownTime] = React.useState(0);

  React.useEffect(() => {
    if (!isLocked) return;

    const interval = setInterval(() => {
      const remaining = getRemainingCooldown();
      setCooldownTime(Math.ceil(remaining / 1000));

      if (remaining <= 0) {
        clearInterval(interval);
        setCooldownTime(0);
      }
    }, 100);

    return () => clearInterval(interval);
  }, [isLocked, getRemainingCooldown]);

  const handlePress = async () => {
    await executeAction(onPress, actionName);
  };

  const getButtonStyle = () => {
    const baseStyle: any[] = [styles.button];

    if (variant === "primary")
      baseStyle.push(styles.primaryButton, { backgroundColor: theme.primary });
    if (variant === "secondary")
      baseStyle.push(styles.secondaryButton, { borderColor: theme.primary });
    if (variant === "danger")
      baseStyle.push(styles.dangerButton, { borderColor: theme.error });

    if (disabled || !canExecute) baseStyle.push(styles.disabledButton);
    if (isLocked)
      baseStyle.push(styles.lockedButton, {
        backgroundColor: theme.backgroundTertiary,
        borderColor: theme.border,
      });

    return baseStyle;
  };

  const getTextStyle = () => {
    const baseStyle: any[] = [styles.buttonText];

    if (variant === "primary") baseStyle.push(styles.primaryButtonText);
    if (variant === "secondary")
      baseStyle.push(styles.secondaryButtonText, { color: theme.primary });
    if (variant === "danger")
      baseStyle.push(styles.dangerButtonText, { color: theme.error });

    if (disabled || !canExecute)
      baseStyle.push(styles.disabledButtonText, { color: theme.textSecondary });

    return baseStyle;
  };

  const renderContent = () => {
    if (isLoading) {
      return (
        <View style={styles.buttonContent}>
          <ActivityIndicator size="small" color="#FFFFFF" />
          <Text style={getTextStyle()}>Processando...</Text>
        </View>
      );
    }

    if (isLocked && showCooldownTimer && cooldownTime > 0) {
      return (
        <View style={styles.buttonContent}>
          <Ionicons name="time" size={16} color={theme.textSecondary} />
          <Text style={getTextStyle()}>Aguarde {cooldownTime}s</Text>
        </View>
      );
    }

    return (
      <View style={styles.buttonContent}>
        {icon && (
          <Ionicons
            name={icon as any}
            size={16}
            color={getTextStyle()[0].color}
          />
        )}
        <Text style={getTextStyle()}>{title}</Text>
      </View>
    );
  };

  return (
    <TouchableOpacity
      style={getButtonStyle()}
      onPress={handlePress}
      disabled={disabled || !canExecute}
      activeOpacity={0.7}
    >
      {renderContent()}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 44,
  },
  buttonContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  buttonText: {
    fontSize: 14,
    fontWeight: "600",
  },

  primaryButton: {

  },
  primaryButtonText: {
    color: "#FFFFFF",
  },

  secondaryButton: {
    backgroundColor: "transparent",
    borderWidth: 1,

  },
  secondaryButtonText: {

  },

  dangerButton: {
    backgroundColor: "transparent",
    borderWidth: 1,

  },
  dangerButtonText: {

  },

  disabledButton: {
    opacity: 0.5,
  },
  disabledButtonText: {

  },

  lockedButton: {

  },
});
