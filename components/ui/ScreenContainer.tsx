import {
  StatusBar,
  StyleSheet,
  View,
  type ViewStyle,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

interface ScreenContainerProps {
  children: React.ReactNode;
  backgroundColor?: string;
  statusBarStyle?: "dark-content" | "light-content";
  style?: ViewStyle;
  edges?: ("top" | "right" | "bottom" | "left")[];
  noSafeArea?: boolean;
  hideStatusBar?: boolean;
}

export default function ScreenContainer({
  children,
  backgroundColor = "#1A1A1A",
  statusBarStyle = "dark-content",
  style,
  edges,
  noSafeArea = false,
  hideStatusBar = false,
}: ScreenContainerProps) {
  if (noSafeArea) {
    return (
      <View style={[styles.container, { backgroundColor }, style]}>
        <StatusBar
          barStyle={statusBarStyle}
          backgroundColor={backgroundColor}
          hidden={hideStatusBar}
        />
        {children}
      </View>
    );
  }

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor }, style]}
      edges={edges}
    >
      <StatusBar
        barStyle={statusBarStyle}
        backgroundColor={backgroundColor}
        hidden={hideStatusBar}
      />
      {children}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
