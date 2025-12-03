import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useRef } from "react";
import {
  Animated,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useTheme } from "../../context/ThemeContext";


export type ToastType = "success" | "error" | "warning" | "info";


interface ToastProps {
  type: ToastType;
  message: string;
  description?: string;
  visible: boolean;
  onDismiss: () => void;
  duration?: number;
}


function ToastComponent({
  type,
  message,
  description,
  visible,
  onDismiss,
  duration = 3000,
}: ToastProps) {
  const { theme } = useTheme();
  const slideAnim = useRef(new Animated.Value(-100)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  const dismissToast = React.useCallback(() => {
    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: -100,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start(() => {
      onDismiss();
    });
  }, [slideAnim, opacityAnim, onDismiss]);

  useEffect(() => {
    if (visible) {

      Animated.parallel([
        Animated.spring(slideAnim, {
          toValue: 0,
          useNativeDriver: true,
          tension: 65,
          friction: 8,
        }),
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();


      const timer = setTimeout(() => {
        dismissToast();
      }, duration);

      return () => clearTimeout(timer);
    }
  }, [visible, duration, dismissToast, slideAnim, opacityAnim]);

  if (!visible) return null;

  const config = getToastConfig(type, theme);

  return (
    <Animated.View
      style={[
        styles.container,
        {
          backgroundColor: config.backgroundColor,
          transform: [{ translateY: slideAnim }],
          opacity: opacityAnim,
        },
      ]}
    >
      <View style={styles.content}>
        <View
          style={[styles.iconContainer, { backgroundColor: config.iconBg }]}
        >
          <Ionicons name={config.icon} size={24} color={config.color} />
        </View>

        <View style={styles.textContainer}>
          <Text style={[styles.message, { color: theme.text }]}>{message}</Text>
          {description && (
            <Text style={[styles.description, { color: theme.textSecondary }]}>
              {description}
            </Text>
          )}
        </View>

        <TouchableOpacity
          onPress={dismissToast}
          style={styles.closeButton}
          activeOpacity={0.7}
        >
          <Ionicons name="close" size={20} color={theme.textSecondary} />
        </TouchableOpacity>
      </View>

      {}
      <View style={[styles.progressBar, { backgroundColor: config.color }]} />
    </Animated.View>
  );
}


function getToastConfig(type: ToastType, theme: any) {
  const configs = {
    success: {
      icon: "checkmark-circle" as const,
      color: theme.success,
      backgroundColor: theme.backgroundSecondary,
      iconBg: theme.successLight,
    },
    error: {
      icon: "close-circle" as const,
      color: theme.error,
      backgroundColor: theme.backgroundSecondary,
      iconBg: theme.errorLight,
    },
    warning: {
      icon: "warning" as const,
      color: theme.warning,
      backgroundColor: theme.backgroundSecondary,
      iconBg: theme.warningLight,
    },
    info: {
      icon: "information-circle" as const,
      color: theme.primary,
      backgroundColor: theme.backgroundSecondary,
      iconBg: theme.primaryLight,
    },
  };

  return configs[type];
}

const Toast = React.memo(ToastComponent);
export default Toast;

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    top: 50,
    left: 16,
    right: 16,
    borderRadius: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
    zIndex: 9999,
  },
  content: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  textContainer: {
    flex: 1,
  },
  message: {
    fontSize: 15,
    fontWeight: "600",
    marginBottom: 2,
  },
  description: {
    fontSize: 13,
    lineHeight: 18,
  },
  closeButton: {
    padding: 4,
    marginLeft: 8,
  },
  progressBar: {
    height: 3,
    width: "100%",
    borderBottomLeftRadius: 12,
    borderBottomRightRadius: 12,
  },
});
