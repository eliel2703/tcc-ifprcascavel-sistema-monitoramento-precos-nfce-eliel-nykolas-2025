import { Ionicons } from "@expo/vector-icons";
import React, { useState, useMemo, useEffect, useCallback, memo } from "react";
import {
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  ScrollView,
  FlatList,
} from "react-native";
import { CachedIcon } from "./CachedIcon";
import CustomAlert from "./CustomAlert";
import iconCacheService from "../../services/iconCacheService";


interface Product {
  id: string;
  name: string;
  iconFamily: "Ionicons" | "MaterialCommunityIcons" | "FontAwesome5";
  icon: string;
  category:
    | "Alimentação"
    | "Higiene"
    | "Limpeza"
    | "Outros"
    | "Não Identificado";
}


interface SelectedProduct extends Product {
  quantity: number;
  unit: string;
  customName?: string;
}

interface ProductSelectionModalProps {
  visible: boolean;
  onClose: () => void;
  onConfirm: (products: SelectedProduct[]) => void;
  preSelectedProducts?: SelectedProduct[];
  products: Product[];
}

const COMMON_UNITS = ["UN", "KG", "L", "PC", "G", "ML", "PCT", "CX"];


export default function ProductSelectionModal({
  visible,
  onClose,
  onConfirm,
  preSelectedProducts = [],
  products,
}: ProductSelectionModalProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedProducts, setSelectedProducts] = useState<
    Map<string, SelectedProduct>
  >(new Map());
  const [expandedProduct, setExpandedProduct] = useState<string | null>(null);
  const [showAlert, setShowAlert] = useState(false);

  useEffect(() => {
    iconCacheService.initialize();
  }, []);

  useEffect(() => {
    if (preSelectedProducts.length > 0 && visible) {
      const map = new Map<string, SelectedProduct>();
      preSelectedProducts.forEach((p) => map.set(p.id, p));
      setSelectedProducts(map);
    }
  }, [preSelectedProducts, visible]);

  const filteredProducts = useMemo(() => {
    if (!searchQuery.trim()) {
      return products;
    }

    const query = searchQuery.toLowerCase().trim();
    return products.filter((product) =>
      product.name.toLowerCase().includes(query)
    );
  }, [searchQuery, products]);

  const groupedProducts = useMemo(() => {
    const groups: { [key: string]: Product[] } = {
      Alimentação: [],
      Higiene: [],
      Limpeza: [],
      Outros: [],
    };

    filteredProducts.forEach((product) => {
      groups[product.category].push(product);
    });

    return Object.entries(groups).filter(([_, prods]) => prods.length > 0);
  }, [filteredProducts]);

  const isSelected = (productId: string) => selectedProducts.has(productId);

  const toggleProductSelection = (product: Product) => {
    const newSelected = new Map(selectedProducts);

    if (newSelected.has(product.id)) {

      setExpandedProduct(expandedProduct === product.id ? null : product.id);
    } else {

      newSelected.set(product.id, {
        ...product,
        quantity: 1,
        unit: "UN",
      });
      setExpandedProduct(product.id);
      setSelectedProducts(newSelected);
    }
  };

  const removeProduct = (productId: string) => {
    const newSelected = new Map(selectedProducts);
    newSelected.delete(productId);
    setExpandedProduct(null);
    setSelectedProducts(newSelected);
  };

  const updateQuantity = (productId: string, quantity: number) => {
    const newSelected = new Map(selectedProducts);
    const product = newSelected.get(productId);
    if (product) {
      product.quantity = Math.max(1, quantity);
      newSelected.set(productId, product);
      setSelectedProducts(newSelected);
    }
  };

  const updateUnit = (productId: string, unit: string) => {
    const newSelected = new Map(selectedProducts);
    const product = newSelected.get(productId);
    if (product) {
      product.unit = unit;
      newSelected.set(productId, product);
      setSelectedProducts(newSelected);
    }
  };

  const updateCustomName = (productId: string, customName: string) => {
    const newSelected = new Map(selectedProducts);
    const product = newSelected.get(productId);
    if (product) {
      product.customName = customName;
      newSelected.set(productId, product);
      setSelectedProducts(newSelected);
    }
  };

  const handleConfirm = () => {
    const selected = Array.from(selectedProducts.values());
    if (selected.length === 0) {
      setShowAlert(true);
      return;
    }
    onConfirm(selected);
    handleClose();
  };

  const handleClose = () => {
    setSearchQuery("");
    setSelectedProducts(new Map());
    setExpandedProduct(null);
    onClose();
  };

  const renderIcon = useCallback((product: Product) => {
    return (
      <CachedIcon
        iconFamily={product.iconFamily}
        iconName={product.icon}
        size={28}
        color="#3498DB"
      />
    );
  }, []);

  const ProductCard: React.FC<{ product: Product }> = memo(({ product }) => {
    const selected = isSelected(product.id);
    const selectedProduct = selectedProducts.get(product.id);
    const isExpanded = expandedProduct === product.id;

    return (
      <View key={product.id} style={styles.productWrapper}>
        <TouchableOpacity
          style={[styles.productCard, selected && styles.productCardSelected]}
          onPress={() => toggleProductSelection(product)}
        >
          <View style={styles.productIcon}>{renderIcon(product)}</View>
          <View style={styles.productInfo}>
            <Text style={styles.productName} numberOfLines={1}>
              {product.name}
            </Text>
            {selected && selectedProduct && (
              <Text style={styles.productQuantity}>
                {selectedProduct.quantity} {selectedProduct.unit}
              </Text>
            )}
          </View>
          <View style={styles.checkboxContainer}>
            {selected ? (
              <Ionicons name="checkmark-circle" size={24} color="#3498DB" />
            ) : (
              <Ionicons name="ellipse-outline" size={24} color="#D1D5DB" />
            )}
          </View>
        </TouchableOpacity>

        {}
        {selected && isExpanded && selectedProduct && (
          <View style={styles.quantityEditor}>
            <View style={styles.quantityControls}>
              <Text style={styles.quantityLabel}>Quantidade:</Text>
              <View style={styles.quantityButtons}>
                <TouchableOpacity
                  style={styles.quantityButton}
                  onPress={() =>
                    updateQuantity(product.id, selectedProduct.quantity - 1)
                  }
                >
                  <Ionicons name="remove" size={20} color="#6B7280" />
                </TouchableOpacity>
                <Text style={styles.quantityValue}>
                  {selectedProduct.quantity}
                </Text>
                <TouchableOpacity
                  style={styles.quantityButton}
                  onPress={() =>
                    updateQuantity(product.id, selectedProduct.quantity + 1)
                  }
                >
                  <Ionicons name="add" size={20} color="#6B7280" />
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.unitSelector}>
              <Text style={styles.unitLabel}>Unidade:</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.unitScroll}
              >
                {COMMON_UNITS.map((unit) => (
                  <TouchableOpacity
                    key={unit}
                    style={[
                      styles.unitChip,
                      selectedProduct.unit === unit && styles.unitChipActive,
                    ]}
                    onPress={() => updateUnit(product.id, unit)}
                  >
                    <Text
                      style={[
                        styles.unitChipText,
                        selectedProduct.unit === unit &&
                          styles.unitChipTextActive,
                      ]}
                    >
                      {unit}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            {}
            <View style={styles.customNameContainer}>
              <Text style={styles.customNameLabel}>
                Personalizar nome (opcional):
              </Text>
              <TextInput
                style={styles.customNameInput}
                placeholder={`Ex: ${
                  product.name === "Refrigerante"
                    ? "Coca-Cola"
                    : product.name === "Cerveja"
                    ? "Heineken"
                    : product.name === "Sabão em Pó"
                    ? "Omo"
                    : "Marca específica"
                }`}
                placeholderTextColor="#9CA3AF"
                value={selectedProduct.customName || ""}
                onChangeText={(text) => updateCustomName(product.id, text)}
                maxLength={50}
              />
              {selectedProduct.customName && (
                <Text style={styles.customNamePreview}>
                  Aparecerá como:{" "}
                  <Text style={styles.customNamePreviewBold}>
                    {product.name} - {selectedProduct.customName}
                  </Text>
                </Text>
              )}
            </View>

            {}
            <TouchableOpacity
              style={styles.removeButton}
              onPress={() => removeProduct(product.id)}
            >
              <Ionicons name="trash-outline" size={18} color="#EF4444" />
              <Text style={styles.removeButtonText}>Remover produto</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    );
  });

  ProductCard.displayName = "ProductCard";

  const renderCategorySection = useCallback(
    ({ item }: { item: [string, Product[]] }) => {
      const [category, categoryProducts] = item;
      return (
        <View style={styles.categorySection}>
          <View style={styles.categoryHeader}>
            <Text style={styles.categoryTitle}>{category}</Text>
            <Text style={styles.categoryCount}>
              ({categoryProducts.length})
            </Text>
          </View>
          <View style={styles.categoryGrid}>
            {categoryProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </View>
        </View>
      );
    },
    [ProductCard]
  );

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={handleClose}
    >
      <View style={styles.container}>
        {}
        <View style={styles.header}>
          <View style={styles.headerTop}>
            <View style={styles.headerLeft}>
              <Text style={styles.headerTitle}>Selecionar Produtos</Text>
              <Text style={styles.headerSubtitle}>
                {selectedProducts.size}{" "}
                {selectedProducts.size === 1 ? "selecionado" : "selecionados"}
              </Text>
            </View>
            <View style={styles.headerRight}>
              {selectedProducts.size > 0 && (
                <TouchableOpacity
                  onPress={handleConfirm}
                  style={styles.confirmHeaderButton}
                >
                  <Ionicons name="checkmark-circle" size={24} color="#3498DB" />
                  <Text style={styles.confirmHeaderText}>Adicionar</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity
                onPress={handleClose}
                style={styles.closeButton}
              >
                <Ionicons name="close" size={28} color="#6B7280" />
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {}
        <View style={styles.searchContainer}>
          <Ionicons name="search-outline" size={20} color="#9CA3AF" />
          <TextInput
            style={styles.searchInput}
            placeholder="Buscar produtos..."
            placeholderTextColor="#9CA3AF"
            value={searchQuery}
            onChangeText={setSearchQuery}
            autoCapitalize="none"
            autoCorrect={false}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery("")}>
              <Ionicons name="close-circle" size={20} color="#9CA3AF" />
            </TouchableOpacity>
          )}
        </View>

        {}
        <FlatList
          data={groupedProducts}
          renderItem={renderCategorySection}
          keyExtractor={(item) => item[0]}
          style={styles.content}
          contentContainerStyle={styles.contentContainer}
          showsVerticalScrollIndicator={false}
          initialNumToRender={3}
          maxToRenderPerBatch={5}
          windowSize={5}
          removeClippedSubviews={true}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Ionicons name="search-outline" size={64} color="#D1D5DB" />
              <Text style={styles.emptyTitle}>Nenhum produto encontrado</Text>
              <Text style={styles.emptySubtitle}>
                Tente buscar por outro termo
              </Text>
            </View>
          }
        />
      </View>

      {}
      <CustomAlert
        visible={showAlert}
        title="Atenção"
        message="Selecione pelo menos um produto"
        type="warning"
        onClose={() => setShowAlert(false)}
      />
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F9FAFB",
  },
  header: {
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
  },
  headerTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  headerLeft: {
    flex: 1,
  },
  headerRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#1F2937",
  },
  headerSubtitle: {
    fontSize: 14,
    color: "#6B7280",
    fontWeight: "500",
  },
  closeButton: {
    padding: 4,
  },
  confirmHeaderButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#EBF5FB",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    gap: 6,
  },
  confirmHeaderText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#3498DB",
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    marginHorizontal: 20,
    marginTop: 16,
    marginBottom: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  searchInput: {
    flex: 1,
    marginLeft: 12,
    fontSize: 16,
    color: "#1F2937",
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    paddingHorizontal: 20,
    paddingBottom: 100,
  },
  categorySection: {
    marginBottom: 24,
  },
  categoryHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  categoryTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#1F2937",
  },
  categoryCount: {
    fontSize: 14,
    fontWeight: "500",
    color: "#9CA3AF",
    marginLeft: 8,
  },
  categoryGrid: {
    gap: 12,
  },
  productWrapper: {
    marginBottom: 8,
  },
  productCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    padding: 14,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: "#E5E7EB",
  },
  productCardSelected: {
    borderColor: "#3498DB",
    backgroundColor: "#EFF6FF",
  },
  productIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#F3F4F6",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  productInfo: {
    flex: 1,
  },
  productName: {
    fontSize: 16,
    fontWeight: "600",
    color: "#1F2937",
    marginBottom: 2,
  },
  productQuantity: {
    fontSize: 13,
    color: "#3498DB",
    fontWeight: "500",
  },
  checkboxContainer: {
    marginLeft: 8,
  },
  quantityEditor: {
    backgroundColor: "#FFFFFF",
    marginTop: -8,
    padding: 16,
    borderBottomLeftRadius: 12,
    borderBottomRightRadius: 12,
    borderWidth: 2,
    borderTopWidth: 0,
    borderColor: "#3498DB",
  },
  quantityControls: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  quantityLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: "#374151",
  },
  quantityButtons: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  quantityButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#F3F4F6",
    justifyContent: "center",
    alignItems: "center",
  },
  quantityValue: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#1F2937",
    minWidth: 40,
    textAlign: "center",
  },
  unitSelector: {
    gap: 8,
  },
  unitLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: "#374151",
    marginBottom: 4,
  },
  unitScroll: {
    flexDirection: "row",
  },
  unitChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: "#F3F4F6",
    marginRight: 8,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  unitChipActive: {
    backgroundColor: "#3498DB",
    borderColor: "#3498DB",
  },
  unitChipText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#6B7280",
  },
  unitChipTextActive: {
    color: "#FFFFFF",
  },
  customNameContainer: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: "#E5E7EB",
  },
  customNameLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: "#374151",
    marginBottom: 8,
  },
  customNameInput: {
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    color: "#1F2937",
    backgroundColor: "#FFFFFF",
  },
  customNamePreview: {
    fontSize: 13,
    color: "#6B7280",
    marginTop: 8,
    fontStyle: "italic",
  },
  customNamePreviewBold: {
    fontWeight: "600",
    color: "#3498DB",
    fontStyle: "normal",
  },
  customPriceContainer: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: "#E5E7EB",
  },
  customPriceLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: "#374151",
    marginBottom: 8,
  },
  priceInputRow: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: 8,
    paddingHorizontal: 12,
    backgroundColor: "#FFFFFF",
  },
  currencySymbol: {
    fontSize: 16,
    fontWeight: "600",
    color: "#6B7280",
    marginRight: 4,
  },
  customPriceInput: {
    flex: 1,
    paddingVertical: 10,
    fontSize: 16,
    color: "#1F2937",
  },
  priceHint: {
    fontSize: 12,
    color: "#6B7280",
    marginTop: 6,
    fontStyle: "italic",
  },
  removeButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    marginTop: 16,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: "#FEE2E2",
    borderWidth: 1,
    borderColor: "#FCA5A5",
  },
  removeButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#EF4444",
  },
  emptyState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 80,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#6B7280",
    marginTop: 16,
  },
  emptySubtitle: {
    fontSize: 14,
    color: "#9CA3AF",
    marginTop: 8,
    marginBottom: 24,
    textAlign: "center",
  },
  footer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 20,
    paddingVertical: 16,
    paddingBottom: 40,
    borderTopWidth: 1,
    borderTopColor: "#E5E7EB",
    elevation: 999,
    zIndex: 999,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
  },
  confirmButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#3498DB",
    paddingVertical: 16,
    borderRadius: 12,
    gap: 8,
    marginBottom: 80,
  },
  confirmButtonText: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#FFFFFF",
  },
});
