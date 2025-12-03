import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  RefreshControl,
  Modal,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useTheme } from "../context/ThemeContext";
import ScreenContainer from "../components/ui/ScreenContainer";
import productHistoryService, {
  ProductHistoryItem,
  ProductHistoryFilters,
} from "../services/productHistoryService";
import { firebaseService } from "../services/firebaseService";
import { DateService } from "../services/dateService";

export default function ProductHistoryScreen() {
  const { theme } = useTheme();

  const [products, setProducts] = useState<ProductHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [lastDoc, setLastDoc] = useState<any>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>("");
  const [selectedStore, setSelectedStore] = useState<string>("");
  const [startDate, setStartDate] = useState<Date | null>(null);
  const [endDate, setEndDate] = useState<Date | null>(null);

  const [categories, setCategories] = useState<string[]>([]);
  const [stores, setStores] = useState<string[]>([]);

  useEffect(() => {
    loadInitialData();
    loadFilterOptions();
  }, []);

  const loadInitialData = async () => {
    try {
      setLoading(true);
      const filters: ProductHistoryFilters = buildFilters();
      const result = await productHistoryService.getProductHistory(filters);

      setProducts(result.items);
      setLastDoc(result.lastDoc);
      setHasMore(result.hasMore);
    } catch (error) {
      console.error("Erro ao carregar histórico:", error);
    } finally {
      setLoading(false);
    }
  };

  const loadFilterOptions = async () => {
    try {
      const [categoriesData, storesData] = await Promise.all([
        productHistoryService.getCategories(),
        productHistoryService.getStores(),
      ]);
      setCategories(categoriesData);
      setStores(storesData);
    } catch (error) {
      console.error("Erro ao carregar opções de filtro:", error);
    }
  };

  const buildFilters = (): ProductHistoryFilters => {
    const filters: ProductHistoryFilters = {};

    if (searchQuery.trim()) {
      filters.searchQuery = searchQuery.trim();
    }

    if (selectedCategory) {
      filters.category = selectedCategory;
    }

    if (selectedStore) {
      filters.store = selectedStore;
    }

    if (startDate) {
      filters.startDate = startDate;
    }

    if (endDate) {
      filters.endDate = endDate;
    }

    return filters;
  };

  const applyFilters = async () => {
    setShowFilters(false);
    setLastDoc(null);
    await loadInitialData();
  };

  const clearFilters = () => {
    setSearchQuery("");
    setSelectedCategory("");
    setSelectedStore("");
    setStartDate(null);
    setEndDate(null);
    setShowFilters(false);
    setLastDoc(null);
    loadInitialData();
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    setLastDoc(null);
    await loadInitialData();
    await loadFilterOptions();
    setRefreshing(false);
  };

  const loadMore = async () => {
    if (loadingMore || !hasMore || !lastDoc) return;

    try {
      setLoadingMore(true);
      const filters = buildFilters();
      const result = await productHistoryService.getProductHistory(
        filters,
        lastDoc
      );

      setProducts((prev) => [...prev, ...result.items]);
      setLastDoc(result.lastDoc);
      setHasMore(result.hasMore);
    } catch (error) {
      console.error("Erro ao carregar mais produtos:", error);
    } finally {
      setLoadingMore(false);
    }
  };

  const renderProductItem = ({ item }: { item: ProductHistoryItem }) => (
    <View
      style={[
        styles.productCard,
        {
          backgroundColor: theme.backgroundSecondary,
          borderColor: theme.border,
        },
      ]}
    >
      <View style={styles.productHeader}>
        <View style={styles.productInfo}>
          <Text style={[styles.productName, { color: theme.text }]}>
            {item.product_name}
          </Text>
          <Text
            style={[styles.productCategory, { color: theme.textSecondary }]}
          >
            {item.category}
          </Text>
        </View>
        <Text style={[styles.productPrice, { color: theme.success }]}>
          {firebaseService.formatCurrency(item.price)}
        </Text>
      </View>

      <View style={styles.productDetails}>
        <View style={styles.detailRow}>
          <Ionicons
            name="business-outline"
            size={14}
            color={theme.textSecondary}
          />
          <Text style={[styles.detailText, { color: theme.textSecondary }]}>
            {item.store_name}
          </Text>
        </View>

        <View style={styles.detailRow}>
          <Ionicons
            name="calendar-outline"
            size={14}
            color={theme.textSecondary}
          />
          <Text style={[styles.detailText, { color: theme.textSecondary }]}>
            {DateService.formatForDisplay(item.purchase_date, false)}
            {item.purchase_time && ` às ${item.purchase_time}`}
          </Text>
        </View>

        {item.store_city && (
          <View style={styles.detailRow}>
            <Ionicons
              name="location-outline"
              size={14}
              color={theme.textSecondary}
            />
            <Text style={[styles.detailText, { color: theme.textSecondary }]}>
              {item.store_city}
            </Text>
          </View>
        )}

        <View style={styles.detailRow}>
          <Ionicons name="cube-outline" size={14} color={theme.textSecondary} />
          <Text style={[styles.detailText, { color: theme.textSecondary }]}>
            {item.quantity} {item.unit} •{" "}
            {firebaseService.formatCurrency(item.unit_price)}/{item.unit}
          </Text>
        </View>
      </View>
    </View>
  );

  const renderFilterModal = () => (
    <Modal
      visible={showFilters}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={() => setShowFilters(false)}
    >
      <View
        style={[styles.modalContainer, { backgroundColor: theme.background }]}
      >
        <View
          style={[
            styles.modalHeader,
            {
              backgroundColor: theme.background,
              borderBottomColor: theme.border,
            },
          ]}
        >
          <TouchableOpacity
            onPress={() => setShowFilters(false)}
            style={[
              styles.modalCloseButton,
              { backgroundColor: theme.backgroundSecondary },
            ]}
          >
            <Ionicons name="close" size={24} color={theme.text} />
          </TouchableOpacity>
          <Text style={[styles.modalTitle, { color: theme.text }]}>
            Filtros
          </Text>
          <TouchableOpacity onPress={clearFilters}>
            <Text style={[styles.clearButton, { color: theme.error }]}>
              Limpar
            </Text>
          </TouchableOpacity>
        </View>

        <View
          style={[styles.modalContent, { backgroundColor: theme.background }]}
        >
          {}
          <View style={styles.filterSection}>
            <Text style={[styles.filterLabel, { color: theme.text }]}>
              Categoria
            </Text>
            <View style={styles.filterChips}>
              {categories.map((category) => (
                <TouchableOpacity
                  key={category}
                  style={[
                    styles.chip,
                    {
                      backgroundColor:
                        selectedCategory === category
                          ? theme.primaryLight
                          : theme.backgroundTertiary,
                      borderColor:
                        selectedCategory === category
                          ? theme.primary
                          : "transparent",
                    },
                  ]}
                  onPress={() =>
                    setSelectedCategory(
                      selectedCategory === category ? "" : category
                    )
                  }
                >
                  <Text
                    style={[
                      styles.chipText,
                      {
                        color:
                          selectedCategory === category
                            ? theme.primary
                            : theme.text,
                      },
                    ]}
                  >
                    {category}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {}
          <View style={styles.filterSection}>
            <Text style={[styles.filterLabel, { color: theme.text }]}>
              Loja
            </Text>
            <View style={styles.filterChips}>
              {stores.map((store) => (
                <TouchableOpacity
                  key={store}
                  style={[
                    styles.chip,
                    {
                      backgroundColor:
                        selectedStore === store
                          ? theme.primaryLight
                          : theme.backgroundTertiary,
                      borderColor:
                        selectedStore === store ? theme.primary : "transparent",
                    },
                  ]}
                  onPress={() =>
                    setSelectedStore(selectedStore === store ? "" : store)
                  }
                >
                  <Text
                    style={[
                      styles.chipText,
                      {
                        color:
                          selectedStore === store ? theme.primary : theme.text,
                      },
                    ]}
                  >
                    {store}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {}
          <TouchableOpacity
            style={[styles.applyButton, { backgroundColor: theme.primary }]}
            onPress={applyFilters}
          >
            <Text style={styles.applyButtonText}>Aplicar Filtros</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );

  const activeFiltersCount = [
    searchQuery,
    selectedCategory,
    selectedStore,
    startDate,
    endDate,
  ].filter(Boolean).length;

  return (
    <ScreenContainer
      statusBarStyle={theme.statusBar}
      backgroundColor={theme.background}
      hideStatusBar={true}
    >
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
          Histórico de Produtos
        </Text>
        <View style={{ width: 24 }} />
      </View>

      {}
      <View
        style={[styles.searchContainer, { backgroundColor: theme.background }]}
      >
        <View
          style={[
            styles.searchBar,
            {
              backgroundColor: theme.backgroundSecondary,
              borderColor: theme.border,
            },
          ]}
        >
          <Ionicons
            name="search-outline"
            size={20}
            color={theme.textSecondary}
          />
          <TextInput
            style={[styles.searchInput, { color: theme.text }]}
            placeholder="Buscar produtos..."
            placeholderTextColor={theme.textSecondary}
            value={searchQuery}
            onChangeText={setSearchQuery}
            onSubmitEditing={applyFilters}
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

        <TouchableOpacity
          style={[
            styles.filterButton,
            { backgroundColor: theme.backgroundSecondary },
          ]}
          onPress={() => setShowFilters(true)}
        >
          <Ionicons name="options-outline" size={20} color={theme.primary} />
          {activeFiltersCount > 0 && (
            <View
              style={[styles.filterBadge, { backgroundColor: theme.error }]}
            >
              <Text style={styles.filterBadgeText}>{activeFiltersCount}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      {}
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.primary} />
          <Text style={[styles.loadingText, { color: theme.textSecondary }]}>
            Carregando histórico...
          </Text>
        </View>
      ) : (
        <FlatList
          data={products}
          renderItem={renderProductItem}
          keyExtractor={(item, index) => {
            let timestamp;
            if (item.created_at instanceof Date) {
              timestamp = item.created_at.getTime();
            } else if (typeof item.created_at === "string") {
              timestamp = new Date(item.created_at).getTime();
            } else {
              timestamp = Date.now();
            }
            const code = item.product_code || "unknown";
            const id = item.id || "";
            return `${id}-${code}-${timestamp}-${index}`;
          }}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor={theme.primary}
            />
          }
          onEndReached={loadMore}
          onEndReachedThreshold={0.5}
          ListFooterComponent={
            loadingMore ? (
              <View style={styles.loadingMore}>
                <ActivityIndicator color={theme.primary} />
              </View>
            ) : null
          }
          ListEmptyComponent={
            <View
              style={[
                styles.emptyContainer,
                { backgroundColor: theme.background },
              ]}
            >
              <Ionicons
                name="cart-outline"
                size={64}
                color={theme.textSecondary}
              />
              <Text style={[styles.emptyTitle, { color: theme.text }]}>
                Nenhum produto encontrado
              </Text>
              <Text
                style={[styles.emptySubtitle, { color: theme.textSecondary }]}
              >
                Tente ajustar os filtros ou faça uma nova busca
              </Text>
            </View>
          }
        />
      )}

      {renderFilterModal()}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 20,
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
    padding: 16,
    gap: 12,
  },
  searchBar: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
  },
  filterButton: {
    width: 48,
    height: 48,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  filterBadge: {
    position: "absolute",
    top: -4,
    right: -4,
    width: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
  },
  filterBadgeText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "700",
  },
  listContent: {
    padding: 16,
  },
  productCard: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
  },
  productHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 12,
  },
  productInfo: {
    flex: 1,
    marginRight: 12,
  },
  productName: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 4,
  },
  productCategory: {
    fontSize: 12,
    fontWeight: "500",
  },
  productPrice: {
    fontSize: 18,
    fontWeight: "700",
  },
  productDetails: {
    gap: 8,
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  detailText: {
    fontSize: 13,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: 16,
  },
  loadingText: {
    fontSize: 14,
  },
  loadingMore: {
    paddingVertical: 20,
    alignItems: "center",
  },
  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 60,
    paddingHorizontal: 32,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: "700",
    marginTop: 16,
    textAlign: "center",
  },
  emptySubtitle: {
    fontSize: 14,
    marginTop: 8,
    textAlign: "center",
  },
  modalContainer: {
    flex: 1,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
    borderBottomWidth: 1,
    paddingTop: 50,
  },
  modalCloseButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "700",
  },
  clearButton: {
    fontSize: 14,
    fontWeight: "600",
  },
  modalContent: {
    flex: 1,
    padding: 20,
  },
  filterSection: {
    marginBottom: 24,
  },
  filterLabel: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 12,
  },
  filterChips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 2,
  },
  chipText: {
    fontSize: 14,
    fontWeight: "500",
  },
  applyButton: {
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 24,
  },
  applyButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
  },
});
