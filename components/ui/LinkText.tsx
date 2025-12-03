import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useTheme } from "../../context/ThemeContext";

interface LinkTextProps {
  text: string;
  linkText: string;
  onPress: () => void;
  disabled?: boolean;
}

export default function LinkText({
  text,
  linkText,
  onPress,
  disabled = false,
}: LinkTextProps) {
  const { theme } = useTheme();

  return (
    <View style={styles.linkContainer}>
      <Text style={[styles.linkText, { color: theme.text }]}>{text}</Text>
      <TouchableOpacity onPress={onPress} disabled={disabled}>
        <Text style={[styles.link, { color: theme.primary }]}>{linkText}</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  linkContainer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingBottom: 30,
    flexWrap: "wrap",
  },
  linkText: {
    fontSize: 16,
    textAlign: "center",
  },
  link: {
    fontSize: 16,
    fontWeight: "600",
  },
});
