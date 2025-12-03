

import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import React, {
  useState,
  useMemo,
  useEffect,
  useCallback,
  useRef,
} from "react";
import {
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  SectionList,
  StatusBar,
  Animated,
  Keyboard,
} from "react-native";
import { CachedIcon } from "../components/ui/CachedIcon";
import {
  PREDEFINED_PRODUCTS,
  type Product,
  type SelectedProduct,
} from "../utils/productsData";
import { useTheme } from "../context/ThemeContext";

export default function ProductSelectionScreen() {
  const { theme } = useTheme();
  const params = useLocalSearchParams();

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedProducts, setSelectedProducts] = useState<
    Map<string, SelectedProduct>
  >(new Map());
  const [expandedProduct, setExpandedProduct] = useState<string | null>(null);

  useEffect(() => {
    if (params.preSelected) {
      try {
        const preSelected = JSON.parse(params.preSelected as string);
        const map = new Map<string, SelectedProduct>();
        preSelected.forEach((p: SelectedProduct) => map.set(p.id, p));
        setSelectedProducts(map);
      } catch (error) {
        console.error("Erro ao carregar produtos pré-selecionados:", error);
      }
    }
  }, [params.preSelected]);

  const sections = useMemo(() => {
    try {
      const query = searchQuery?.toLowerCase().trim() || "";
      const filtered = query
        ? PREDEFINED_PRODUCTS.filter(
            (product) =>
              product.name.toLowerCase().includes(query) ||
              product.category.toLowerCase().includes(query)
          )
        : PREDEFINED_PRODUCTS;

      const grouped: Record<string, Product[]> = {};
      filtered.forEach((product) => {
        if (!grouped[product.category]) {
          grouped[product.category] = [];
        }
        grouped[product.category].push(product);
      });

      return Object.entries(grouped)
        .sort((a, b) => a[0].localeCompare(b[0]))
        .map(([category, products]) => ({
          title: category,
          data: products,
        }));
    } catch (error) {
      console.error("Erro ao filtrar produtos:", error);
      return [];
    }
  }, [searchQuery]);

  const toggleProductSelection = useCallback((product: Product) => {
    setSelectedProducts((prev) => {
      const updatedProducts = new Map(prev);

      if (prev.has(product.id)) {
        setExpandedProduct((current) =>
          current === product.id ? null : product.id
        );
        return prev;
      } else {
        const selectedProduct: SelectedProduct = {
          ...product,
          quantity: 1,
          unit: "UN",
        };
        updatedProducts.set(product.id, selectedProduct);
        setExpandedProduct(product.id);
        return updatedProducts;
      }
    });
  }, []);

  const updateQuantity = useCallback(
    (productId: string, increment: boolean) => {
      setSelectedProducts((prev) => {
        const product = prev.get(productId);
        if (!product) return prev;

        const delta = increment ? 1 : -1;
        const newQuantity = Math.max(1, product.quantity + delta);
        const updatedProduct = { ...product, quantity: newQuantity };
        const updatedProducts = new Map(prev);
        updatedProducts.set(productId, updatedProduct);
        return updatedProducts;
      });
    },
    []
  );

  const updateUnit = useCallback((productId: string, unit: string) => {
    setSelectedProducts((prev) => {
      const product = prev.get(productId);
      if (!product) return prev;

      const updatedProduct = { ...product, unit };
      const updatedProducts = new Map(prev);
      updatedProducts.set(productId, updatedProduct);
      return updatedProducts;
    });
  }, []);

  const updateCustomName = useCallback(
    (productId: string, customName: string) => {
      setSelectedProducts((prev) => {
        const product = prev.get(productId);
        if (!product) return prev;

        const updatedProduct = { ...product, customName };
        const updatedProducts = new Map(prev);
        updatedProducts.set(productId, updatedProduct);
        return updatedProducts;
      });
    },
    []
  );

  const removeProduct = useCallback((productId: string) => {
    setSelectedProducts((prev) => {
      const updatedProducts = new Map(prev);
      updatedProducts.delete(productId);
      return updatedProducts;
    });
    setExpandedProduct(null);
  }, []);

  const handleConfirm = () => {
    const products = Array.from(selectedProducts.values());
    router.back();

    if (global.onProductsSelected) {
      global.onProductsSelected(products);
    }
  };

  const renderIcon = useCallback((product: Product, theme: any) => {
    return (
      <CachedIcon
        iconFamily={product.iconFamily}
        iconName={product.icon}
        size={28}
        color={theme.primary}
      />
    );
  }, []);

  const ProductCard = React.memo<{
    product: Product;
    selected: boolean;
    selectedProduct: SelectedProduct | undefined;
    isExpanded: boolean;
    onToggle: (product: Product) => void;
    onExpand: (productId: string) => void;
    onUpdateQuantity: (productId: string, increment: boolean) => void;
    onUpdateUnit: (productId: string, unit: string) => void;
    onUpdateCustomName: (productId: string, name: string) => void;
    onRemove: (productId: string) => void;
  }>(
    ({
      product,
      selected,
      selectedProduct,
      isExpanded,
      onToggle,
      onExpand,
      onUpdateQuantity,
      onUpdateUnit,
      onUpdateCustomName,
      onRemove,
    }) => {
      const scaleAnim = useRef(new Animated.Value(1)).current;

      const [localCustomName, setLocalCustomName] = useState(
        selectedProduct?.customName || ""
      );

      const [isEditingName, setIsEditingName] = useState(false);

      const [localQuantity, setLocalQuantity] = useState(
        selectedProduct?.quantity.toString() || "1"
      );
      const [isEditingQuantity, setIsEditingQuantity] = useState(false);

      useEffect(() => {
        if (selectedProduct) {
          setLocalCustomName(selectedProduct.customName || "");
          setLocalQuantity(selectedProduct.quantity.toString());
        }
      }, [product.id, selectedProduct?.customName, selectedProduct?.quantity]);

      const handleCustomNameChange = (text: string) => {
        setLocalCustomName(text);
      };

      const handleCustomNameBlur = () => {
        setIsEditingName(false);
        onUpdateCustomName(product.id, localCustomName);
      };

      const handleQuantityChange = (text: string) => {
        const numericText = text.replace(/[^0-9]/g, "");
        setLocalQuantity(numericText);
      };

      const handleQuantityBlur = () => {
        setIsEditingQuantity(false);
        const quantity = parseInt(localQuantity) || 1;
        const validQuantity = Math.max(1, quantity);
        setLocalQuantity(validQuantity.toString());

        if (selectedProduct) {
          const delta = validQuantity - selectedProduct.quantity;
          if (delta !== 0) {
            for (let i = 0; i < Math.abs(delta); i++) {
              onUpdateQuantity(product.id, delta > 0);
            }
          }
        }
      };

      const handleQuantityButtonPress = (increment: boolean) => {
        if (isEditingName) return;
        onUpdateQuantity(product.id, increment);
      };

      const handlePress = () => {

        Keyboard.dismiss();

        setTimeout(() => {
          Animated.sequence([
            Animated.timing(scaleAnim, {
              toValue: 0.95,
              duration: 100,
              useNativeDriver: true,
            }),
            Animated.spring(scaleAnim, {
              toValue: 1,
              friction: 3,
              tension: 40,
              useNativeDriver: true,
            }),
          ]).start();

          onToggle(product);
        }, 100);
      };

      return (
        <Animated.View
          style={[styles.productWrapper, { transform: [{ scale: scaleAnim }] }]}
        >
          <TouchableOpacity
            style={[
              styles.productCard,
              {
                backgroundColor: selected
                  ? theme.primaryLight
                  : theme.backgroundSecondary,
                borderColor: selected ? theme.primary : "transparent",
              },
            ]}
            onPress={handlePress}
            activeOpacity={0.7}
          >
            <View
              style={[
                styles.productIcon,
                { backgroundColor: theme.backgroundTertiary },
              ]}
            >
              {renderIcon(product, theme)}
            </View>
            <View style={styles.productInfo}>
              <Text
                style={[styles.productName, { color: theme.text }]}
                numberOfLines={1}
              >
                {product.name}
              </Text>
              {selected && selectedProduct && (
                <Text
                  style={[styles.productQuantity, { color: theme.primary }]}
                >
                  {selectedProduct.quantity} {selectedProduct.unit}
                </Text>
              )}
            </View>
            {selected ? (
              <Ionicons
                name="checkmark-circle"
                size={24}
                color={theme.primary}
              />
            ) : (
              <Ionicons name="ellipse-outline" size={24} color={theme.border} />
            )}
          </TouchableOpacity>

          {}
          {selected && isExpanded && selectedProduct && (
            <View
              style={[
                styles.expandedDetails,
                {
                  backgroundColor: theme.backgroundSecondary,
                  borderColor: theme.primary,
                },
              ]}
            >
              {}
              <View style={styles.customNameSection}>
                <Text
                  style={[styles.sectionLabel, { color: theme.textSecondary }]}
                >
                  Nome Personalizado (opcional):
                </Text>
                <TextInput
                  style={[
                    styles.customNameInput,
                    {
                      backgroundColor: theme.backgroundTertiary,
                      color: theme.text,
                      borderColor: isEditingName ? theme.primary : theme.border,
                      borderWidth: isEditingName ? 2 : 1,
                    },
                  ]}
                  placeholder={product.name}
                  placeholderTextColor={theme.textSecondary}
                  value={localCustomName}
                  onChangeText={handleCustomNameChange}
                  onFocus={() => setIsEditingName(true)}
                  onBlur={handleCustomNameBlur}
                  onSubmitEditing={handleCustomNameBlur}
                  maxLength={50}
                  autoCorrect={false}
                  autoCapitalize="none"
                  returnKeyType="done"
                  blurOnSubmit={true}
                />
              </View>

              {}
              <View style={styles.quantitySection}>
                <Text
                  style={[styles.sectionLabel, { color: theme.textSecondary }]}
                >
                  Quantidade:
                </Text>
                <View style={styles.quantityControls}>
                  <TouchableOpacity
                    style={[
                      styles.quantityButton,
                      {
                        backgroundColor: theme.backgroundTertiary,
                        opacity: isEditingName ? 0.5 : 1,
                      },
                    ]}
                    onPress={() => handleQuantityButtonPress(false)}
                    disabled={isEditingName}
                  >
                    <Ionicons
                      name="remove"
                      size={20}
                      color={theme.textSecondary}
                    />
                  </TouchableOpacity>

                  {isEditingQuantity ? (
                    <TextInput
                      style={[
                        styles.quantityValue,
                        {
                          color: theme.text,
                          borderBottomWidth: 2,
                          borderBottomColor: theme.primary,
                          minWidth: 50,
                          textAlign: "center",
                        },
                      ]}
                      value={localQuantity}
                      onChangeText={handleQuantityChange}
                      onBlur={handleQuantityBlur}
                      onSubmitEditing={handleQuantityBlur}
                      keyboardType="numeric"
                      returnKeyType="done"
                      blurOnSubmit={true}
                      selectTextOnFocus={true}
                      maxLength={4}
                    />
                  ) : (
                    <TouchableOpacity
                      onPress={() => {
                        if (!isEditingName) {
                          setIsEditingQuantity(true);
                        }
                      }}
                      disabled={isEditingName}
                    >
                      <Text
                        style={[
                          styles.quantityValue,
                          {
                            color: theme.text,
                            opacity: isEditingName ? 0.5 : 1,
                          },
                        ]}
                      >
                        {selectedProduct.quantity}
                      </Text>
                    </TouchableOpacity>
                  )}

                  <TouchableOpacity
                    style={[
                      styles.quantityButton,
                      {
                        backgroundColor: theme.backgroundTertiary,
                        opacity: isEditingName ? 0.5 : 1,
                      },
                    ]}
                    onPress={() => handleQuantityButtonPress(true)}
                    disabled={isEditingName}
                  >
                    <Ionicons
                      name="add"
                      size={20}
                      color={theme.textSecondary}
                    />
                  </TouchableOpacity>
                </View>
              </View>

              {}
              <View style={styles.unitSection}>
                <Text
                  style={[styles.sectionLabel, { color: theme.textSecondary }]}
                >
                  Unidade:
                </Text>
                <View style={styles.unitButtons}>
                  {["UN", "KG", "L", "CX", "PCT"].map((unit) => (
                    <TouchableOpacity
                      key={unit}
                      style={[
                        styles.unitButton,
                        {
                          backgroundColor:
                            selectedProduct.unit === unit
                              ? theme.primaryLight
                              : theme.backgroundTertiary,
                          borderColor:
                            selectedProduct.unit === unit
                              ? theme.primary
                              : "transparent",
                          opacity: isEditingName ? 0.5 : 1,
                        },
                      ]}
                      onPress={() => {
                        if (!isEditingName) {
                          onUpdateUnit(product.id, unit);
                        }
                      }}
                      disabled={isEditingName}
                    >
                      <Text
                        style={[
                          styles.unitButtonText,
                          {
                            color:
                              selectedProduct.unit === unit
                                ? theme.primary
                                : theme.textSecondary,
                          },
                        ]}
                      >
                        {unit}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {}
              <TouchableOpacity
                style={[
                  styles.removeButton,
                  {
                    backgroundColor: theme.errorLight,
                    opacity: isEditingName ? 0.5 : 1,
                  },
                ]}
                onPress={() => {
                  if (!isEditingName) {
                    onRemove(product.id);
                  }
                }}
                disabled={isEditingName}
              >
                <Ionicons name="trash-outline" size={18} color={theme.error} />
                <Text style={[styles.removeButtonText, { color: theme.error }]}>
                  Remover produto
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </Animated.View>
      );
    },
    (prevProps, nextProps) => {
      return (
        prevProps.product.id === nextProps.product.id &&
        prevProps.selected === nextProps.selected &&
        prevProps.isExpanded === nextProps.isExpanded &&
        prevProps.selectedProduct?.quantity ===
          nextProps.selectedProduct?.quantity &&
        prevProps.selectedProduct?.unit === nextProps.selectedProduct?.unit
      );
    }
  );

  ProductCard.displayName = "ProductCard";

  const renderSectionHeader = useCallback(
    ({ section }: { section: { title: string; data: Product[] } }) => (
      <View
        style={[
          styles.categoryHeader,
          { backgroundColor: theme.backgroundTertiary },
        ]}
      >
        <Text style={[styles.categoryTitle, { color: theme.text }]}>
          {section.title}
        </Text>
        <Text style={[styles.categoryCount, { color: theme.textSecondary }]}>
          ({section.data.length})
        </Text>
      </View>
    ),
    [theme]
  );

  const renderProduct = useCallback(
    ({ item }: { item: Product }) => {
      const selected = selectedProducts.has(item.id);
      const selectedProduct = selectedProducts.get(item.id);
      const isExpanded = expandedProduct === item.id;

      return (
        <ProductCard
          product={item}
          selected={selected}
          selectedProduct={selectedProduct}
          isExpanded={isExpanded}
          onToggle={toggleProductSelection}
          onExpand={setExpandedProduct}
          onUpdateQuantity={updateQuantity}
          onUpdateUnit={updateUnit}
          onUpdateCustomName={updateCustomName}
          onRemove={removeProduct}
        />
      );
    },
    [
      selectedProducts,
      expandedProduct,
      toggleProductSelection,
      updateQuantity,
      updateUnit,
      updateCustomName,
      removeProduct,
      ProductCard,
    ]
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <StatusBar
        barStyle={theme.statusBar}
        backgroundColor={theme.background}
      />
      {}
      <View
        style={[
          styles.header,
          {
            backgroundColor: theme.backgroundSecondary,
            borderBottomColor: theme.border,
          },
        ]}
      >
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backButton}
        >
          <Ionicons name="arrow-back" size={24} color={theme.text} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: theme.text }]}>
          Selecionar Produtos
        </Text>
        <View style={{ width: 24 }} />
      </View>

      {}
      <View
        style={[
          styles.searchContainer,
          {
            backgroundColor: theme.backgroundSecondary,
            borderColor: theme.border,
          },
        ]}
      >
        <Ionicons name="search-outline" size={20} color={theme.textSecondary} />
        <TextInput
          style={[styles.searchInput, { color: theme.text }]}
          placeholder="Buscar produto..."
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholderTextColor={theme.textSecondary}
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => setSearchQuery("")}>
            <Ionicons
              name="close-circle"
              size={20}
              color={theme.textSecondary}
            />
          </TouchableOpacity>
        )}
      </View>

      {}
      <SectionList
        key={searchQuery}
        sections={sections}
        renderItem={renderProduct}
        renderSectionHeader={renderSectionHeader}
        keyExtractor={(item) => item.id}
        style={styles.content}
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
        stickySectionHeadersEnabled={true}
        keyboardShouldPersistTaps="always"
        keyboardDismissMode="none"
        initialNumToRender={10}
        maxToRenderPerBatch={10}
        windowSize={5}
        removeClippedSubviews={false}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Ionicons name="search-outline" size={64} color={theme.border} />
            <Text style={[styles.emptyTitle, { color: theme.textSecondary }]}>
              Nenhum produto encontrado
            </Text>
            <Text
              style={[styles.emptySubtitle, { color: theme.textSecondary }]}
            >
              Tente buscar por outro termo
            </Text>
          </View>
        }
      />

      {}
      {selectedProducts.size > 0 && (
        <View
          style={[
            styles.footer,
            {
              backgroundColor: theme.backgroundSecondary,
              borderTopColor: theme.border,
            },
          ]}
        >
          <TouchableOpacity
            style={[styles.confirmButton, { backgroundColor: theme.primary }]}
            onPress={handleConfirm}
          >
            <Ionicons name="checkmark-circle" size={24} color="#FFFFFF" />
            <Text style={styles.confirmButtonText}>
              Adicionar {selectedProducts.size}{" "}
              {selectedProducts.size === 1 ? "produto" : "produtos"}
            </Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 16,
    borderBottomWidth: 1,
  },
  backButton: {
    padding: 4,
  },
  title: {
    fontSize: 18,
    fontWeight: "700",
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginHorizontal: 20,
    marginVertical: 16,
    borderRadius: 12,
    borderWidth: 1,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    paddingBottom: 100,
  },
  categoryHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  categoryTitle: {
    fontSize: 16,
    fontWeight: "700",
  },
  categoryCount: {
    fontSize: 14,
    fontWeight: "500",
  },
  productWrapper: {
    paddingHorizontal: 20,
    paddingVertical: 4,
  },
  productCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderRadius: 12,
    borderWidth: 2,
    gap: 12,
  },
  productIcon: {
    width: 48,
    height: 48,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  productInfo: {
    flex: 1,
  },
  productName: {
    fontSize: 15,
    fontWeight: "600",
    marginBottom: 2,
  },
  productQuantity: {
    fontSize: 13,
    fontWeight: "500",
  },
  expandedDetails: {
    padding: 16,
    borderBottomLeftRadius: 12,
    borderBottomRightRadius: 12,
    borderWidth: 2,
    borderTopWidth: 0,
    marginTop: -12,
    gap: 16,
  },
  customNameSection: {
    gap: 8,
  },
  customNameInput: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    fontSize: 15,
  },
  quantitySection: {
    gap: 8,
  },
  sectionLabel: {
    fontSize: 14,
    fontWeight: "600",
  },
  quantityControls: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
  },
  quantityButton: {
    width: 36,
    height: 36,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  quantityValue: {
    fontSize: 18,
    fontWeight: "700",
    minWidth: 40,
    textAlign: "center",
  },
  unitSection: {
    gap: 8,
  },
  unitButtons: {
    flexDirection: "row",
    gap: 8,
    flexWrap: "wrap",
  },
  unitButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 2,
  },
  unitButtonText: {
    fontSize: 14,
    fontWeight: "600",
  },
  removeButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 10,
    borderRadius: 8,
  },
  removeButtonText: {
    fontSize: 14,
    fontWeight: "600",
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: "700",
    marginTop: 16,
  },
  emptySubtitle: {
    fontSize: 14,
    marginTop: 8,
  },
  footer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    padding: 20,
    borderTopWidth: 1,
  },
  confirmButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 16,
    borderRadius: 12,
    gap: 8,
  },
  confirmButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
  },
});
