import type React from "react";
import {
  ActivityIndicator,
  Text,
  TouchableOpacity,
  type TextStyle,
  type ViewStyle,
} from "react-native";
import { useTheme } from "../../context/ThemeContext";

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: "primary" | "secondary" | "social-google";
  disabled?: boolean;
  loading?: boolean;
  icon?: React.ReactNode;
  style?: ViewStyle;
  textStyle?: TextStyle;
}

export default function Button({
  title,
  onPress,
  variant = "primary",
  disabled = false,
  loading = false,
  icon,
  style,
  textStyle,
}: ButtonProps) {
  const { theme } = useTheme();

  const getButtonStyle = (): ViewStyle => {
    switch (variant) {
      case "secondary":
        return {
          backgroundColor: theme.backgroundTertiary,
          borderRadius: 12,
          paddingVertical: 16,
          paddingHorizontal: 24,
          minHeight: 56,
          justifyContent: "center",
          alignItems: "center",
          flexDirection: "row",
          gap: 8,
          maxWidth: 500,
          width: "100%",
          borderWidth: 1,
          borderColor: theme.border,
        };
      case "social-google":
        return {
          backgroundColor: theme.backgroundSecondary,
          borderRadius: 12,
          paddingVertical: 16,
          paddingHorizontal: 24,
          minHeight: 56,
          justifyContent: "center",
          alignItems: "center",
          flexDirection: "row",
          gap: 8,
          maxWidth: 500,
          width: "100%",
          borderWidth: 1,
          borderColor: theme.border,
        };
      default:
        return {
          backgroundColor: theme.primary,
          borderRadius: 12,
          paddingVertical: 16,
          paddingHorizontal: 24,
          minHeight: 56,
          justifyContent: "center",
          alignItems: "center",
          flexDirection: "row",
          gap: 8,
          maxWidth: 500,
          width: "100%",
        };
    }
  };

  const getTextStyle = (): TextStyle => {
    switch (variant) {
      case "secondary":
        return {
          color: theme.text,
          fontSize: 16,
          fontWeight: "600",
        };
      case "social-google":
        return {
          color: theme.text,
          fontSize: 16,
          fontWeight: "600",
        };
      default:
        return {
          color: "#FFFFFF",
          fontSize: 16,
          fontWeight: "600",
        };
    }
  };

  return (
    <TouchableOpacity
      style={[getButtonStyle(), disabled && { opacity: 0.5 }, style]}
      onPress={onPress}
      activeOpacity={0.8}
      disabled={disabled || loading}
    >
      {loading ? (
        <ActivityIndicator
          color={variant === "primary" ? "#FFFFFF" : theme.primary}
          size="small"
        />
      ) : (
        <>
          {icon}
          <Text style={[getTextStyle(), textStyle]}>{title}</Text>
        </>
      )}
    </TouchableOpacity>
  );
}
