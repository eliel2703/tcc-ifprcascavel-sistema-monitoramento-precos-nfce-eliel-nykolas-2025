import { Ionicons } from "@expo/vector-icons";
import React from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useTheme } from "../../context/ThemeContext";


interface InfoModalProps {
  visible: boolean;
  title: string;
  icon?: keyof typeof Ionicons.glyphMap;
  iconColor?: string;
  children: React.ReactNode;
  onClose: () => void;
}


export default function InfoModal({
  visible,
  title,
  icon = "information-circle",
  iconColor = "#3498DB",
  children,
  onClose,
}: InfoModalProps) {
  const { theme } = useTheme();

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.modalContainer}>
        {}
        <Pressable style={styles.overlay} onPress={onClose}>
          <View style={styles.overlayBackground} />
        </Pressable>

        {}
        <View style={styles.modalCard} pointerEvents="box-none">
          <View
            style={[
              styles.modal,
              { backgroundColor: theme.backgroundSecondary },
            ]}
          >
            {}
            <View style={[styles.header, { borderBottomColor: theme.border }]}>
              <View
                style={[
                  styles.iconContainer,
                  { backgroundColor: `${iconColor}15` },
                ]}
              >
                <Ionicons name={icon} size={32} color={iconColor} />
              </View>
              <Text style={[styles.title, { color: theme.text }]}>{title}</Text>
              <Pressable style={styles.closeButton} onPress={onClose}>
                <Ionicons
                  name="close-circle"
                  size={28}
                  color={theme.textSecondary}
                />
              </Pressable>
            </View>

            {}
            <ScrollView
              style={styles.content}
              contentContainerStyle={styles.contentContainer}
              showsVerticalScrollIndicator={false}
            >
              {children}
            </ScrollView>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 1,
  },
  overlayBackground: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
  },
  modalContainer: {
    flex: 1,
  },
  modalCard: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
    zIndex: 2,
  },
  modal: {
    width: "100%",
    maxWidth: 400,
    maxHeight: "80%",
    borderRadius: 24,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 20,
    },
    shadowOpacity: 0.25,
    shadowRadius: 30,
    elevation: 20,
  },
  header: {
    alignItems: "center",
    paddingTop: 30,
    paddingHorizontal: 24,
    paddingBottom: 20,
    borderBottomWidth: 1,
    position: "relative",
  },
  iconContainer: {
    width: 70,
    height: 70,
    borderRadius: 35,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  title: {
    fontSize: 22,
    fontWeight: "700",
    textAlign: "center",
  },
  closeButton: {
    position: "absolute",
    top: 16,
    right: 16,
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: 24,
  },
});


export function InfoText({ children }: { children: React.ReactNode }) {
  const { theme } = useTheme();
  return (
    <Text style={[infoStyles.text, { color: theme.textSecondary }]}>
      {children}
    </Text>
  );
}


export function InfoSection({
  icon,
  iconColor = "#3498DB",
  title,
  children,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  iconColor?: string;
  title: string;
  children: React.ReactNode;
}) {
  const { theme } = useTheme();

  return (
    <View style={infoStyles.section}>
      <View style={infoStyles.sectionHeader}>
        <Ionicons name={icon} size={20} color={iconColor} />
        <Text style={[infoStyles.sectionTitle, { color: theme.text }]}>
          {title}
        </Text>
      </View>
      {children}
    </View>
  );
}


export function InfoItem({
  icon,
  text,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  text: string;
}) {
  const { theme } = useTheme();

  return (
    <View style={infoStyles.item}>
      <Ionicons name={icon} size={16} color={theme.textSecondary} />
      <Text style={[infoStyles.itemText, { color: theme.textSecondary }]}>
        {text}
      </Text>
    </View>
  );
}

const infoStyles = StyleSheet.create({
  text: {
    fontSize: 15,
    lineHeight: 24,
    marginBottom: 16,
  },
  section: {
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "600",
    marginLeft: 8,
  },
  item: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
    paddingLeft: 8,
  },
  itemText: {
    fontSize: 14,
    marginLeft: 8,
    flex: 1,
  },
});
