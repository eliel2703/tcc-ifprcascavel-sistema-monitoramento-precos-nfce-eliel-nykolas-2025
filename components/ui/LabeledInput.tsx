import {
  StyleSheet,
  Text,
  View,
  type TextInputProps,
  type ViewStyle,
} from "react-native";
import { useTheme } from "../../context/ThemeContext";
import Input from "./Input";

interface LabeledInputProps extends TextInputProps {
  label: string;
  required?: boolean;
  containerStyle?: ViewStyle;
  inputContainerStyle?: ViewStyle;
}

export default function LabeledInput({
  label,
  required = false,
  containerStyle,
  inputContainerStyle,
  ...inputProps
}: LabeledInputProps) {
  const { theme } = useTheme();

  return (
    <View style={[styles.container, containerStyle]}>
      <Text style={[styles.label, { color: theme.text }]}>
        {label}
        {required && (
          <Text style={[styles.required, { color: theme.error }]}> *</Text>
        )}
      </Text>
      <Input
        containerStyle={inputContainerStyle || styles.inputContainer}
        {...inputProps}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: "500",
    marginBottom: 8,
  },
  required: {},
  inputContainer: {
    marginBottom: 0,
  },
});
