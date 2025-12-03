import {
  Ionicons,
  MaterialCommunityIcons,
  FontAwesome5,
} from "@expo/vector-icons";
import React, { useState } from "react";
import {
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  ScrollView,
} from "react-native";

interface Product {
  id: string;
  name: string;
  iconFamily: "Ionicons" | "MaterialCommunityIcons" | "FontAwesome5";
  icon: string;
  category: "Alimentação" | "Higiene" | "Limpeza" | "Outros";
}

interface AddProductModalProps {
  visible: boolean;
  onClose: () => void;
  onAddProduct: (product: Omit<Product, "id">) => void;
}


export default function AddProductModal({
  visible,
  onClose,
  onAddProduct,
}: AddProductModalProps) {
  const [productName, setProductName] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<
    "Alimentação" | "Higiene" | "Limpeza" | "Outros"
  >("Alimentação");
  const [selectedIconFamily, setSelectedIconFamily] = useState<
    "Ionicons" | "MaterialCommunityIcons" | "FontAwesome5"
  >("Ionicons");
  const [selectedIcon, setSelectedIcon] = useState("add-circle");
  const [showIconPicker, setShowIconPicker] = useState(false);

  const categories = ["Alimentação", "Higiene", "Limpeza", "Outros"] as const;


  const popularIcons = {
    Ionicons: [
      "add-circle",
      "cart",
      "basket",
      "fast-food",
      "restaurant",
      "cafe",
      "pizza",
      "beer",
      "water",
      "ice-cream",
      "egg",
      "fish",
      "nutrition",
      "leaf",
      "sparkles",
      "heart",
      "home",
      "cube",
      "medical",
      "fitness",
      "bulb",
      "flame",
      "star",
      "checkmark-circle",
    ],
    MaterialCommunityIcons: [
      "food-apple",
      "food-variant",
      "food-steak",
      "food-drumstick",
      "noodles",
      "rice",
      "baguette",
      "cheese",
      "bottle-soda",
      "cup",
      "tea",
      "bowl-mix",
      "fruit-watermelon",
      "carrot",
      "leaf",
      "spray",
      "hand-wash",
      "toothbrush-electric",
      "soap",
      "shaker",
      "bottle-tonic",
      "flask",
      "cube-outline",
      "package-variant",
    ],
    FontAwesome5: [
      "apple-alt",
      "carrot",
      "drumstick-bite",
      "fish",
      "hamburger",
      "hotdog",
      "ice-cream",
      "lemon",
      "pepper-hot",
      "pizza-slice",
      "seedling",
      "wine-bottle",
      "bread-slice",
      "candy-cane",
      "cookie",
      "cheese",
      "egg",
      "bacon",
      "mug-hot",
      "birthday-cake",
      "spray-can",
      "broom",
      "lightbulb",
      "fire",
    ],
  };

  const handleSave = () => {
    if (!productName.trim()) {
      return;
    }

    onAddProduct({
      name: productName.trim(),
      iconFamily: selectedIconFamily,
      icon: selectedIcon,
      category: selectedCategory,
    });


    setProductName("");
    setSelectedCategory("Alimentação");
    setSelectedIconFamily("Ionicons");
    setSelectedIcon("add-circle");
    setShowIconPicker(false);
    onClose();
  };

  const renderIcon = (iconName: string, family: string) => {
    const iconProps = { size: 28, color: "#3498DB" };
    switch (family) {
      case "MaterialCommunityIcons":
        return <MaterialCommunityIcons name={iconName as any} {...iconProps} />;
      case "FontAwesome5":
        return <FontAwesome5 name={iconName as any} {...iconProps} />;
      default:
        return <Ionicons name={iconName as any} {...iconProps} />;
    }
  };

  const renderSelectedIcon = () => {
    const iconProps = { size: 48, color: "#3498DB" };
    switch (selectedIconFamily) {
      case "MaterialCommunityIcons":
        return (
          <MaterialCommunityIcons name={selectedIcon as any} {...iconProps} />
        );
      case "FontAwesome5":
        return <FontAwesome5 name={selectedIcon as any} {...iconProps} />;
      default:
        return <Ionicons name={selectedIcon as any} {...iconProps} />;
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          {}
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Novo Produto Personalizado</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color="#6B7280" />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            {}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Nome do Produto</Text>
              <TextInput
                style={styles.input}
                value={productName}
                onChangeText={setProductName}
                placeholder="Ex: Chocolate Favorito"
                placeholderTextColor="#9CA3AF"
              />
            </View>

            {}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Categoria</Text>
              <View style={styles.categoriesRow}>
                {categories.map((category) => (
                  <TouchableOpacity
                    key={category}
                    style={[
                      styles.categoryChip,
                      selectedCategory === category &&
                        styles.categoryChipActive,
                    ]}
                    onPress={() => setSelectedCategory(category)}
                  >
                    <Text
                      style={[
                        styles.categoryChipText,
                        selectedCategory === category &&
                          styles.categoryChipTextActive,
                      ]}
                    >
                      {category}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Ícone</Text>
              <TouchableOpacity
                style={styles.iconPreview}
                onPress={() => setShowIconPicker(!showIconPicker)}
              >
                <View style={styles.iconPreviewContainer}>
                  {renderSelectedIcon()}
                </View>
                <Text style={styles.iconPreviewText}>
                  {selectedIcon} ({selectedIconFamily})
                </Text>
                <Ionicons name="chevron-down" size={20} color="#6B7280" />
              </TouchableOpacity>

              {}
              {showIconPicker && (
                <View style={styles.iconPicker}>
                  {}
                  <View style={styles.iconFamilySelector}>
                    {(
                      [
                        "Ionicons",
                        "MaterialCommunityIcons",
                        "FontAwesome5",
                      ] as const
                    ).map((family) => (
                      <TouchableOpacity
                        key={family}
                        style={[
                          styles.familyButton,
                          selectedIconFamily === family &&
                            styles.familyButtonActive,
                        ]}
                        onPress={() => {
                          setSelectedIconFamily(family);
                          setSelectedIcon(popularIcons[family][0]);
                        }}
                      >
                        <Text
                          style={[
                            styles.familyButtonText,
                            selectedIconFamily === family &&
                              styles.familyButtonTextActive,
                          ]}
                        >
                          {family === "MaterialCommunityIcons"
                            ? "Material"
                            : family === "FontAwesome5"
                            ? "FontAwesome"
                            : "Ionicons"}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>

                  {}
                  <ScrollView style={styles.iconsGrid} nestedScrollEnabled>
                    <View style={styles.iconsGridContent}>
                      {popularIcons[selectedIconFamily].map((iconName) => (
                        <TouchableOpacity
                          key={iconName}
                          style={[
                            styles.iconOption,
                            selectedIcon === iconName &&
                              styles.iconOptionActive,
                          ]}
                          onPress={() => setSelectedIcon(iconName)}
                        >
                          {renderIcon(iconName, selectedIconFamily)}
                        </TouchableOpacity>
                      ))}
                    </View>
                  </ScrollView>
                </View>
              )}
            </View>
          </ScrollView>

          {}
          <View style={styles.modalActions}>
            <TouchableOpacity style={styles.cancelButton} onPress={onClose}>
              <Text style={styles.cancelButtonText}>Cancelar</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.saveButton,
                !productName.trim() && styles.saveButtonDisabled,
              ]}
              onPress={handleSave}
              disabled={!productName.trim()}
            >
              <Text style={styles.saveButtonText}>Adicionar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 20,
    paddingHorizontal: 20,
    paddingBottom: 40,
    maxHeight: "90%",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 24,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#1F2937",
  },
  closeButton: {
    padding: 4,
  },
  inputGroup: {
    marginBottom: 24,
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: "#374151",
    marginBottom: 10,
  },
  input: {
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
    color: "#1F2937",
    backgroundColor: "#F9FAFB",
  },
  categoriesRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  categoryChip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: "#F3F4F6",
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  categoryChipActive: {
    backgroundColor: "#EFF6FF",
    borderColor: "#3498DB",
  },
  categoryChipText: {
    fontSize: 14,
    fontWeight: "500",
    color: "#6B7280",
  },
  categoryChipTextActive: {
    color: "#3498DB",
    fontWeight: "600",
  },
  iconPreview: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: 12,
    backgroundColor: "#F9FAFB",
  },
  iconPreviewContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "#EFF6FF",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  iconPreviewText: {
    flex: 1,
    fontSize: 14,
    color: "#6B7280",
  },
  iconPicker: {
    marginTop: 12,
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: 12,
    padding: 12,
    backgroundColor: "#FFFFFF",
  },
  iconFamilySelector: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 12,
  },
  familyButton: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: "#F3F4F6",
    alignItems: "center",
  },
  familyButtonActive: {
    backgroundColor: "#3498DB",
  },
  familyButtonText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#6B7280",
  },
  familyButtonTextActive: {
    color: "#FFFFFF",
  },
  iconsGrid: {
    maxHeight: 250,
  },
  iconsGridContent: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  iconOption: {
    width: 50,
    height: 50,
    borderRadius: 8,
    backgroundColor: "#F9FAFB",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: "transparent",
  },
  iconOptionActive: {
    backgroundColor: "#EFF6FF",
    borderColor: "#3498DB",
  },
  modalActions: {
    flexDirection: "row",
    gap: 12,
    marginTop: 20,
  },
  cancelButton: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    backgroundColor: "#F3F4F6",
    alignItems: "center",
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#6B7280",
  },
  saveButton: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    backgroundColor: "#3498DB",
    alignItems: "center",
  },
  saveButtonDisabled: {
    backgroundColor: "#D1D5DB",
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#FFFFFF",
  },
});
