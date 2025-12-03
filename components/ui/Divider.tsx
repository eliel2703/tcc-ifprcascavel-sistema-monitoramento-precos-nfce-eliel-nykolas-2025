import { StyleSheet, Text, View } from "react-native";
import { useTheme } from "../../context/ThemeContext";

interface DividerProps {
  text?: string;
}

export default function Divider({ text }: DividerProps) {
  const { theme } = useTheme();

  return (
    <View style={styles.dividerContainer}>
      <View style={[styles.dividerLine, { backgroundColor: theme.border }]} />
      {text && (
        <Text style={[styles.dividerText, { color: theme.textSecondary }]}>
          {text}
        </Text>
      )}
      <View style={[styles.dividerLine, { backgroundColor: theme.border }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  dividerContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 24,
    width: "100%",
    maxWidth: 350,
  },
  dividerLine: {
    flex: 1,
    height: 1,
  },
  dividerText: {
    marginHorizontal: 16,
    fontSize: 14,
    fontWeight: "400",
    textAlign: "center",
  },
});
