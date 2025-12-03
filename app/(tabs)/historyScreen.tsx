"use client";



import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import Button from "../../components/ui/Button";
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import EmptyState from "../../components/ui/EmptyState";
import InvoiceFiltersModal from "../../components/ui/InvoiceFiltersModal";
import ScreenContainer from "../../components/ui/ScreenContainer";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import {
  firebaseService,
  type FirebaseInvoice,
  type InvoiceFilters,
} from "../../services/firebaseService";
import { logger } from "../../utils/logger";
import { ResponsiveUtils } from "../../utils/responsiveUtils";

const INVOICES_CACHE_KEY = "invoices_cache";

interface InvoiceCardProps {
  invoice: FirebaseInvoice;
  onPress: () => void;
  onDelete: () => void;
  isDeleting?: boolean;
}

function InvoiceCard({
  invoice,
  onPress,
  onDelete,
  isDeleting = false,
}: InvoiceCardProps) {
  const { theme } = useTheme();
  const totalItems = invoice.items.length;
  const purchasedDate =
    firebaseService.formatDate(invoice.invoice_date) || "Data não disponível";
  const scannedDateTime =
    firebaseService.formatDateTime(invoice.scanned_at) || "N/A";

  return (
    <TouchableOpacity
      style={[
        styles.invoiceCard,
        { backgroundColor: theme.backgroundSecondary },
      ]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={styles.cardHeader}>
        <View style={styles.storeInfo}>
          <Text
            style={[styles.storeName, { color: theme.text }]}
            numberOfLines={1}
            allowFontScaling={false}
          >
            {invoice.store_name || "Loja não identificada"}
          </Text>
          <Text
            style={[styles.invoiceNumber, { color: theme.textSecondary }]}
            numberOfLines={1}
            allowFontScaling={false}
          >
            NF-e: {invoice.invoice_number || "N/A"}
          </Text>
        </View>
        <View style={styles.cardActions}>
          <Text
            style={[styles.amount, { color: theme.primary }]}
            numberOfLines={1}
            ellipsizeMode="tail"
            allowFontScaling={false}
          >
            {firebaseService.formatCurrency(invoice.total_amount) || "R$ 0,00"}
          </Text>
          <TouchableOpacity
            style={[
              styles.deleteButton,
              isDeleting && styles.deleteButtonDisabled,
            ]}
            onPress={onDelete}
            disabled={isDeleting}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            {isDeleting ? (
              <ActivityIndicator size="small" color="#EF4444" />
            ) : (
              <Ionicons name="trash-outline" size={20} color="#EF4444" />
            )}
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.cardBody}>
        <View style={styles.infoRow}>
          <View style={styles.infoItem}>
            <Ionicons name="basket-outline" size={18} color={theme.primary} />
            <Text
              style={[styles.infoText, { color: theme.textSecondary }]}
              allowFontScaling={false}
            >
              {totalItems} {totalItems === 1 ? "item" : "itens"}
            </Text>
          </View>

          <View style={styles.infoItem}>
            <Ionicons
              name="calendar-outline"
              size={18}
              color={theme.textSecondary}
            />
            <Text
              style={[styles.infoText, { color: theme.textSecondary }]}
              allowFontScaling={false}
            >
              {purchasedDate}
            </Text>
          </View>
        </View>

        {invoice.discounts && invoice.discounts > 0 ? (
          <View
            style={[
              styles.discountBadge,
              { backgroundColor: theme.successLight },
            ]}
          >
            <Ionicons name="pricetag" size={16} color={theme.success} />
            <Text
              style={[styles.discountText, { color: theme.success }]}
              allowFontScaling={false}
            >
              Economia: {firebaseService.formatCurrency(invoice.discounts)}
            </Text>
          </View>
        ) : null}
      </View>

      <View style={[styles.cardFooter, { borderTopColor: theme.border }]}>
        <View style={styles.scannedBadge}>
          <Ionicons name="qr-code-outline" size={16} color={theme.primary} />
          <Text
            style={[styles.scannedText, { color: theme.textSecondary }]}
            allowFontScaling={false}
          >
            Escaneada: {scannedDateTime}
          </Text>
        </View>

        <Ionicons
          name="chevron-forward"
          size={20}
          color={theme.textSecondary}
        />
      </View>
    </TouchableOpacity>
  );
}

export default function HistoryScreen() {
  const { user } = useAuth();
  const { theme } = useTheme();
  const [invoices, setInvoices] = useState<FirebaseInvoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [filters, setFilters] = useState<InvoiceFilters>({
    sortBy: "scanned_at",
    sortOrder: "desc",
  });

  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [showErrorDialog, setShowErrorDialog] = useState(false);
  const [selectedInvoice, setSelectedInvoice] =
    useState<FirebaseInvoice | null>(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [deletingInvoiceId, setDeletingInvoiceId] = useState<string | null>(
    null
  );

  const loadFromCache = useCallback(async () => {
    try {
      const cached = await AsyncStorage.getItem(INVOICES_CACHE_KEY);
      if (cached) {
        const parsedCache = JSON.parse(cached);
        setInvoices(parsedCache);
        logger.info("📦 Loaded", parsedCache.length, "invoices from cache");
        return true;
      }
    } catch (error) {
      logger.error("Error loading cache:", error);
    }
    return false;
  }, []);

  const saveToCache = useCallback(async (data: FirebaseInvoice[]) => {
    try {
      await AsyncStorage.setItem(INVOICES_CACHE_KEY, JSON.stringify(data));
      logger.info("💾 Saved", data.length, "invoices to cache");
    } catch (error) {
      logger.error("Error saving cache:", error);
    }
  }, []);


  const loadInvoices = useCallback(
    async (useCache = true) => {
      if (!user) return;

      try {

        if (useCache) {
          const hasCache = await loadFromCache();
          if (hasCache) {
            setLoading(false);

            loadInvoices(false);
            return;
          }
        }

        setLoading(!useCache);
        logger.info("📋 Loading invoices from Firebase for user:", user.uid);
        const userInvoices = await firebaseService.getUserInvoices(
          user.uid,
          undefined,
          filters
        );
        setInvoices(userInvoices);
        await saveToCache(userInvoices);
        logger.info("✅ Loaded", userInvoices.length, "invoices from Firebase");
      } catch (error) {
        logger.error("Error fetching invoices:", error);
        setErrorMessage("Não foi possível carregar as compras.");
        setShowErrorDialog(true);
      } finally {
        setLoading(false);
      }
    },
    [user, filters, loadFromCache, saveToCache]
  );

  useEffect(() => {
    if (user) {
      loadInvoices();
    }
  }, [user, filters, refreshKey, loadInvoices]);


  useFocusEffect(
    useCallback(() => {
      if (user) {
        const checkAndReload = async () => {
          try {
            const needsReload = await AsyncStorage.getItem(
              "history_needs_reload"
            );
            if (needsReload === "true") {
              logger.info(
                "🔄 Nota fiscal adicionada, recarregando histórico..."
              );
              await AsyncStorage.removeItem("history_needs_reload");
              await AsyncStorage.removeItem(INVOICES_CACHE_KEY);
              await loadInvoices(false);
            }
          } catch (error) {
            logger.error("Error checking reload flag:", error);
          }
        };

        checkAndReload();
      }
      return () => {};
    }, [user, loadInvoices])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadInvoices(false);
    setRefreshing(false);
  };

  const forceRefresh = () => {
    setRefreshKey((prev) => prev + 1);
  };

  const handleInvoicePress = (invoice: FirebaseInvoice) => {
    router.push({
      pathname: "../invoice-details",
      params: { invoiceId: invoice.id },
    });
  };

  const handleDeleteInvoice = (invoice: FirebaseInvoice) => {
    setSelectedInvoice(invoice);
    setShowDeleteDialog(true);
  };

  const confirmDelete = async () => {
    if (!selectedInvoice) return;

    setShowDeleteDialog(false);
    setDeletingInvoiceId(selectedInvoice.id!);

    try {

      await firebaseService.deleteInvoice(selectedInvoice.id!);


      setInvoices((prev) =>
        prev.filter((inv) => inv.id !== selectedInvoice.id)
      );


      AsyncStorage.removeItem(INVOICES_CACHE_KEY).catch((err) =>
        logger.error("Error clearing cache:", err)
      );
    } catch (error) {
      logger.error("Error deleting invoice:", error);
      setErrorMessage("Não foi possível excluir a nota fiscal");
      setShowErrorDialog(true);
    } finally {
      setDeletingInvoiceId(null);
    }
  };

  const handleApplyFilters = (newFilters: InvoiceFilters) => {
    setFilters(newFilters);
    setShowFilters(false);
  };

  const clearFilters = () => {
    setFilters({
      sortBy: "scanned_at",
      sortOrder: "desc",
    });
    setShowFilters(false);
  };

  const getTotalSpent = () => {
    return invoices.reduce((total, invoice) => total + invoice.total_amount, 0);
  };

  const getThisMonthSpent = () => {
    const now = new Date();
    const thisMonth = invoices.filter((invoice) => {
      const invoiceDate = new Date(invoice.invoice_date);
      return (
        invoiceDate.getMonth() === now.getMonth() &&
        invoiceDate.getFullYear() === now.getFullYear()
      );
    });
    return thisMonth.reduce(
      (total, invoice) => total + invoice.total_amount,
      0
    );
  };

  const hasActiveFilters = () => {
    return (
      filters.dateFrom ||
      filters.dateTo ||
      filters.minAmount ||
      filters.maxAmount ||
      filters.minItems ||
      filters.maxItems ||
      filters.storeName
    );
  };

  if (loading) {
    return (
      <ScreenContainer
        backgroundColor={theme.background}
        statusBarStyle={theme.statusBar}
        hideStatusBar={true}
      >
        <View style={styles.content}>
          <View style={styles.loadingContainer}>
            <Text style={[styles.loadingText, { color: theme.textSecondary }]}>
              Carregando histórico...
            </Text>
          </View>
        </View>
      </ScreenContainer>
    );
  }

  if (invoices.length === 0) {
    return (
      <ScreenContainer
        backgroundColor={theme.background}
        statusBarStyle={theme.statusBar}
        hideStatusBar={true}
      >
        <View style={styles.content}>
          <EmptyState
            icon="receipt-outline"
            title={
              hasActiveFilters()
                ? "Nenhuma nota encontrada"
                : "Nenhuma nota fiscal ainda"
            }
            subtitle={
              hasActiveFilters()
                ? "Tente ajustar os filtros de busca"
                : "Escaneie QR codes de notas fiscais para começar a acompanhar seus gastos"
            }
          />
          <View style={styles.emptyButtonsContainer}>
            {hasActiveFilters() ? (
              <Button
                title="Limpar Filtros"
                onPress={clearFilters}
                variant="secondary"
              />
            ) : (
              <>
                <TouchableOpacity
                  style={[
                    styles.scanButton,
                    { backgroundColor: theme.primary },
                  ]}
                  onPress={() => router.push("/(tabs)/qrScreen")}
                  activeOpacity={0.7}
                >
                  <Ionicons name="qr-code" size={24} color="#FFFFFF" />
                  <Text style={styles.scanButtonText}>
                    Escanear primeira nota
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.productHistoryEmptyButton,
                    { borderColor: theme.border },
                  ]}
                  onPress={() => router.push("../product-history")}
                  activeOpacity={0.7}
                >
                  <Ionicons
                    name="analytics-outline"
                    size={20}
                    color={theme.primary}
                  />
                  <Text
                    style={[
                      styles.productHistoryEmptyText,
                      { color: theme.primary },
                    ]}
                  >
                    Histórico de Produtos
                  </Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer
      backgroundColor={theme.background}
      statusBarStyle={theme.statusBar}
      hideStatusBar={true}
    >
      <View style={styles.content}>
        {}
        <View style={styles.header}>
          <Text style={[styles.title, { color: theme.text }]}>
            Histórico de Compras
          </Text>
          <View style={styles.headerActions}>
            {hasActiveFilters() ? (
              <TouchableOpacity
                style={styles.clearFiltersButton}
                onPress={clearFilters}
              >
                <Ionicons name="close-circle" size={20} color={theme.error} />
              </TouchableOpacity>
            ) : null}
            <TouchableOpacity
              style={[
                styles.filterButton,
                {
                  backgroundColor: hasActiveFilters()
                    ? theme.primary
                    : theme.backgroundSecondary,
                },
              ]}
              onPress={() => setShowFilters(true)}
            >
              <Ionicons
                name="filter"
                size={20}
                color={hasActiveFilters() ? "#FFFFFF" : theme.primary}
              />
            </TouchableOpacity>
          </View>
        </View>

        {}
        <View style={styles.productHistoryContainer}>
          <TouchableOpacity
            style={[
              styles.productHistoryButton,
              {
                backgroundColor: theme.primaryLight,
                borderColor: theme.primary,
              },
            ]}
            onPress={() => router.push("../product-history")}
            activeOpacity={0.7}
          >
            <View
              style={[
                styles.productHistoryIcon,
                { backgroundColor: theme.primary },
              ]}
            >
              <Ionicons name="analytics-outline" size={24} color="#FFFFFF" />
            </View>
            <View style={styles.productHistoryText}>
              <Text
                style={[styles.productHistoryTitle, { color: theme.primary }]}
              >
                Histórico de Produtos
              </Text>
              <Text
                style={[
                  styles.productHistorySubtitle,
                  { color: theme.textSecondary },
                ]}
              >
                Veja todos os produtos já comprados no GenTracker de forma
                anônima
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={24} color={theme.primary} />
          </TouchableOpacity>
        </View>

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
        >
          {}
          <View style={styles.statsContainer}>
            <View
              style={[
                styles.statCard,
                { backgroundColor: theme.backgroundSecondary },
              ]}
            >
              <Ionicons name="wallet-outline" size={24} color={theme.primary} />
              <Text style={[styles.statValue, { color: theme.primary }]}>
                {firebaseService.formatCurrency(getTotalSpent())}
              </Text>
              <Text style={[styles.statLabel, { color: theme.textSecondary }]}>
                Total Gasto
              </Text>
            </View>

            <View
              style={[
                styles.statCard,
                { backgroundColor: theme.backgroundSecondary },
              ]}
            >
              <Ionicons
                name="calendar-outline"
                size={24}
                color={theme.success}
              />
              <Text style={[styles.statValue, { color: theme.primary }]}>
                {firebaseService.formatCurrency(getThisMonthSpent())}
              </Text>
              <Text style={[styles.statLabel, { color: theme.textSecondary }]}>
                Este Mês
              </Text>
            </View>

            <View
              style={[
                styles.statCard,
                { backgroundColor: theme.backgroundSecondary },
              ]}
            >
              <Ionicons
                name="receipt-outline"
                size={24}
                color={theme.warning}
              />
              <Text style={[styles.statValue, { color: theme.primary }]}>
                {invoices.length}
              </Text>
              <Text style={[styles.statLabel, { color: theme.textSecondary }]}>
                Notas
              </Text>
            </View>
          </View>

          {}
          {}
          {hasActiveFilters() ? (
            <View
              style={[
                styles.activeFiltersContainer,
                {
                  backgroundColor: theme.backgroundSecondary,
                  borderColor: theme.border,
                },
              ]}
            >
              <Text style={[styles.activeFiltersTitle, { color: theme.text }]}>
                Filtros ativos:
              </Text>
              <View style={styles.activeFiltersList}>
                {filters.dateFrom ? (
                  <View
                    style={[
                      styles.activeFilter,
                      {
                        backgroundColor: theme.primaryLight,
                        borderColor: theme.primary,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.activeFilterText,
                        { color: theme.primary },
                      ]}
                    >
                      De: {firebaseService.formatDate(filters.dateFrom)}
                    </Text>
                  </View>
                ) : null}
                {filters.dateTo ? (
                  <View
                    style={[
                      styles.activeFilter,
                      {
                        backgroundColor: theme.primaryLight,
                        borderColor: theme.primary,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.activeFilterText,
                        { color: theme.primary },
                      ]}
                    >
                      Até: {firebaseService.formatDate(filters.dateTo)}
                    </Text>
                  </View>
                ) : null}
                {filters.minAmount ? (
                  <View
                    style={[
                      styles.activeFilter,
                      {
                        backgroundColor: theme.primaryLight,
                        borderColor: theme.primary,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.activeFilterText,
                        { color: theme.primary },
                      ]}
                    >
                      Min: {firebaseService.formatCurrency(filters.minAmount)}
                    </Text>
                  </View>
                ) : null}
                {filters.maxAmount ? (
                  <View
                    style={[
                      styles.activeFilter,
                      {
                        backgroundColor: theme.primaryLight,
                        borderColor: theme.primary,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.activeFilterText,
                        { color: theme.primary },
                      ]}
                    >
                      Max: {firebaseService.formatCurrency(filters.maxAmount)}
                    </Text>
                  </View>
                ) : null}
                {filters.storeName ? (
                  <View
                    style={[
                      styles.activeFilter,
                      {
                        backgroundColor: theme.primaryLight,
                        borderColor: theme.primary,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.activeFilterText,
                        { color: theme.primary },
                      ]}
                    >
                      Loja: {filters.storeName}
                    </Text>
                  </View>
                ) : null}
              </View>
            </View>
          ) : null}

          {}
          <View style={styles.invoicesList}>
            {invoices.map((invoice) => (
              <InvoiceCard
                key={`${invoice.id}-${refreshKey}`}
                invoice={invoice}
                onPress={() => handleInvoicePress(invoice)}
                onDelete={() => handleDeleteInvoice(invoice)}
                isDeleting={deletingInvoiceId === invoice.id}
              />
            ))}
          </View>

          {}
          {}
          {invoices.length >= 50 ? (
            <View style={styles.loadMoreContainer}>
              <TouchableOpacity
                style={[
                  styles.loadMoreButton,
                  { backgroundColor: theme.backgroundSecondary },
                ]}
                onPress={forceRefresh}
              >
                <Text
                  style={[styles.loadMoreText, { color: theme.textSecondary }]}
                >
                  Carregar Mais
                </Text>
              </TouchableOpacity>
            </View>
          ) : null}
        </ScrollView>

        {}
        <InvoiceFiltersModal
          visible={showFilters}
          filters={filters}
          onApply={handleApplyFilters}
          onClose={() => setShowFilters(false)}
          onClear={clearFilters}
        />

        {}
        <ConfirmDialog
          visible={showDeleteDialog}
          title="Confirmar Exclusão"
          message={
            selectedInvoice
              ? `Tem certeza que deseja excluir a nota fiscal de ${selectedInvoice.store_name}?`
              : ""
          }
          onConfirm={confirmDelete}
          onCancel={() => setShowDeleteDialog(false)}
          confirmText="Excluir"
          cancelText="Cancelar"
        />

        {}
        <ConfirmDialog
          visible={showErrorDialog}
          title="Erro"
          message={errorMessage}
          onConfirm={() => setShowErrorDialog(false)}
          confirmText="OK"
        />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
    paddingTop: ResponsiveUtils.getVerticalSpacing(),
    paddingHorizontal: ResponsiveUtils.getHorizontalPadding(),
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: ResponsiveUtils.getVerticalSpacing(),
  },
  title: {
    fontSize: ResponsiveUtils.getFontSizes().header,
    fontWeight: "bold",
    flexShrink: 1,
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  filterButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
  },
  filterButtonActive: {
    backgroundColor: "#3498DB",
  },
  clearFiltersButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "transparent",
    justifyContent: "center",
    alignItems: "center",
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 120,
  },
  productHistoryContainer: {
    marginBottom: 16,
  },
  productHistoryButton: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderRadius: 16,
    borderWidth: 2,
    gap: 12,
  },
  productHistoryIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  productHistoryText: {
    flex: 1,
  },
  productHistoryTitle: {
    fontSize: 16,
    fontWeight: "700",
    marginBottom: 2,
  },
  productHistorySubtitle: {
    fontSize: 13,
  },
  statsContainer: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 20,
    paddingHorizontal: 2,
  },
  statCard: {
    flex: 1,
    borderRadius: 16,
    padding: 16,
    alignItems: "center",
    gap: 8,
    marginHorizontal: 2,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
    marginTop: 10,
  },
  statValue: {
    fontSize: 14,
    fontWeight: "700",
    marginTop: 4,
  },
  statLabel: {
    fontSize: 11,
    textAlign: "center",
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    fontSize: 16,
  },
  buttonContainer: {
    marginTop: 30,
    alignItems: "center",
  },
  emptyButtonsContainer: {
    position: "absolute",
    bottom: 120,
    left: 20,
    right: 20,
    gap: 12,
  },
  scanButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderRadius: 12,
    gap: 12,
  },
  scanButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "600",
  },
  productHistoryEmptyButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 12,
    gap: 8,
    borderWidth: 2,
    backgroundColor: "transparent",
  },
  productHistoryEmptyText: {
    fontSize: 16,
    fontWeight: "600",
  },
  activeFiltersContainer: {
    paddingHorizontal: ResponsiveUtils.getHorizontalPadding(),
    marginBottom: ResponsiveUtils.getVerticalSpacing(),
  },
  activeFiltersTitle: {
    fontSize: ResponsiveUtils.getFontSizes().medium,
    fontWeight: "600",
    marginBottom: ResponsiveUtils.getSpacing().sm,
  },
  activeFiltersList: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    maxWidth: "100%",
  },
  activeFilter: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    maxWidth: "100%",
  },
  activeFilterText: {
    fontSize: 12,
    fontWeight: "500",
    flexShrink: 1,
  },
  invoicesList: {
    paddingHorizontal: 2,
    gap: ResponsiveUtils.getSpacing().md,
  },
  invoiceCard: {
    borderRadius: 16,
    padding: 16,
    gap: 12,
    marginHorizontal: 2,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
    position: "relative",
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  storeInfo: {
    flex: 1,
    marginRight: 8,
  },
  storeName: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 4,
    flexShrink: 1,
  },
  invoiceNumber: {
    fontSize: 12,
    flexShrink: 1,
  },
  cardActions: {
    alignItems: "flex-end",
    gap: 8,
    minWidth: 90,
    flexShrink: 0,
  },
  amount: {
    fontSize: 12,
    fontWeight: "bold",
  },
  deleteButton: {
    padding: 4,
  },
  deleteButtonDisabled: {
    opacity: 0.5,
  },
  cardBody: {
    gap: 12,
  },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
  },
  infoItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flex: 1,
  },
  infoText: {
    fontSize: 13,
    fontWeight: "500",
    flex: 1,
  },
  discountBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    alignSelf: "flex-start",
  },
  discountText: {
    fontSize: 12,
    fontWeight: "600",
  },
  cardFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: 8,
    borderTopWidth: 1,
  },
  scannedBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flex: 1,
  },
  scannedText: {
    fontSize: 11,
    fontWeight: "500",
    flexShrink: 1,
  },
  itemsInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    minWidth: 80,
  },
  itemsText: {
    fontSize: 14,
    flexShrink: 1,
  },
  dateInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flexShrink: 1,
  },
  dateText: {
    fontSize: 14,
    flexShrink: 1,
  },
  discountInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 8,
    marginBottom: 8,
    paddingHorizontal: 4,
  },
  loadMoreContainer: {
    paddingHorizontal: 20,
    paddingTop: 20,
    alignItems: "center",
  },
  loadMoreButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  loadMoreText: {
    fontSize: 14,
    fontWeight: "500",
  },
});
