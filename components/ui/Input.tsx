import { Ionicons } from "@expo/vector-icons";
import React from "react";
import {
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
  type TextInputProps,
  type ViewStyle,
} from "react-native";
import { useTheme } from "../../context/ThemeContext";

interface InputProps extends TextInputProps {
  containerStyle?: ViewStyle;
  isPassword?: boolean;
  showPassword?: boolean;
  onTogglePassword?: () => void;
}

const Input = React.forwardRef<TextInput, InputProps>(
  (
    {
      containerStyle,
      isPassword = false,
      showPassword = false,
      onTogglePassword,
      style,
      ...props
    },
    ref
  ) => {
    const { theme } = useTheme();

    return (
      <View style={[styles.inputContainer, containerStyle]}>
        <TextInput
          ref={ref}
          style={[
            styles.textInput,
            {
              borderColor: theme.border,
              color: theme.text,
              backgroundColor: theme.backgroundTertiary,
            },
            isPassword && styles.passwordInput,
            style,
          ]}
          placeholderTextColor={theme.textTertiary}
          secureTextEntry={isPassword && !showPassword}
          {...props}
        />
        {isPassword && onTogglePassword && (
          <TouchableOpacity
            style={styles.eyeIconContainer}
            onPress={onTogglePassword}
            disabled={props.editable === false}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons
              name={showPassword ? "eye" : "eye-off"}
              size={20}
              color={theme.textTertiary}
            />
          </TouchableOpacity>
        )}
      </View>
    );
  }
);

Input.displayName = "Input";

export default Input;

const styles = StyleSheet.create({
  inputContainer: {
    marginBottom: 16,
    position: "relative",
    width: "100%",
    maxWidth: 500,
  },
  textInput: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 16,
    fontSize: 16,
    width: "100%",
    minHeight: 56,
  },
  passwordInput: {
    paddingRight: 50,
  },
  eyeIconContainer: {
    position: "absolute",
    right: 16,
    top: 0,
    bottom: 0,
    justifyContent: "center",
    alignItems: "center",
    width: 24,
    minHeight: 56,
  },
});
