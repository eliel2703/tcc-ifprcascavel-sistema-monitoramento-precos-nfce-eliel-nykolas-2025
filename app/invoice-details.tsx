"use client";

import { Ionicons } from "@expo/vector-icons";
import DateTimePicker from "@react-native-community/datetimepicker";
import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import CustomAlert from "../components/ui/CustomAlert";
import DiscountIndicator from "../components/ui/DiscountIndicator";
import FluidLoader from "../components/ui/FluidLoader";
import ScreenContainer from "../components/ui/ScreenContainer";
import { useTheme } from "../context/ThemeContext";
import { DateService } from "../services/dateService";
import {
  firebaseService,
  type FirebaseInvoice,
} from "../services/firebaseService";

interface ProductItemProps {
  item: any;
  index: number;
}

function ProductItem({ item, index }: ProductItemProps) {
  const { theme } = useTheme();

  const getCategoryColor = (category: string) => {
    const colors: Record<string, string> = {
      Alimentação: "#27AE60",
      Bebidas: "#3498DB",
      Limpeza: "#9B59B6",
      Higiene: "#E91E63",
      Decoração: "#FF9800",
      Eletrônicos: "#607D8B",
      Papelaria: "#795548",
      PetShop: "#4CAF50",
      Medicamentos: "#F44336",
      Domésticas: "#2196F3",
      Acessórios: "#E91E63",
      Lazer: "#FF5722",
      Automotivo: "#424242",
      Jardinagem: "#8BC34A",
      Outros: "#9E9E9E",
    };
    return colors[category] || colors["Outros"];
  };

  return (
    <View
      style={[
        styles.productItem,
        {
          backgroundColor: theme.backgroundSecondary,
          borderColor: theme.border,
        },
      ]}
    >
      <View style={styles.productHeader}>
        <View style={styles.productInfo}>
          <Text
            style={[styles.productName, { color: theme.text }]}
            numberOfLines={2}
            allowFontScaling={false}
          >
            {item.name}
          </Text>
          {item.code ? (
            <Text
              style={[styles.productCode, { color: theme.textSecondary }]}
              numberOfLines={1}
              allowFontScaling={false}
            >
              #{item.code}
            </Text>
          ) : null}
        </View>
        <View
          style={[
            styles.categoryBadge,
            {
              backgroundColor: `${getCategoryColor(
                item.category || "Outros"
              )}15`,
              borderColor: getCategoryColor(item.category || "Outros"),
            },
          ]}
        >
          <Text
            style={[
              styles.categoryText,
              { color: getCategoryColor(item.category || "Outros") },
            ]}
            numberOfLines={1}
            allowFontScaling={false}
          >
            {item.category || "Outros"}
          </Text>
        </View>
      </View>

      <View style={styles.productDetails}>
        <View style={styles.detailRow}>
          <View style={styles.detailItem}>
            <Text
              style={[styles.detailLabel, { color: theme.textSecondary }]}
              allowFontScaling={false}
            >
              Quantidade
            </Text>
            <Text
              style={[styles.detailValue, { color: theme.text }]}
              allowFontScaling={false}
            >
              {item.quantity} {item.unit}
            </Text>
          </View>
          <View style={styles.detailItem}>
            <Text
              style={[styles.detailLabel, { color: theme.textSecondary }]}
              allowFontScaling={false}
            >
              Unitário
            </Text>
            <Text
              style={[styles.detailValue, { color: theme.text }]}
              allowFontScaling={false}
            >
              {firebaseService.formatCurrency(item.unit_price)}
            </Text>
          </View>
        </View>
        <View style={[styles.totalRow, { borderTopColor: theme.border }]}>
          <Text
            style={[styles.totalLabel, { color: theme.textSecondary }]}
            allowFontScaling={false}
          >
            Total
          </Text>
          <Text
            style={[styles.totalValue, { color: theme.primary }]}
            allowFontScaling={false}
          >
            {firebaseService.formatCurrency(item.total_price)}
          </Text>
        </View>
      </View>
    </View>
  );
}

export default function InvoiceDetailsScreen() {
  const { theme } = useTheme();
  const { invoiceId } = useLocalSearchParams<{ invoiceId: string }>();
  const [invoice, setInvoice] = useState<FirebaseInvoice | null>(null);
  const [loading, setLoading] = useState(true);
  const [showDateModal, setShowDateModal] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [saving, setSaving] = useState(false);

  const [showAlert, setShowAlert] = useState(false);
  const [alertConfig, setAlertConfig] = useState<{
    title: string;
    message: string;
    type: "success" | "error" | "warning" | "info";
  }>({
    title: "",
    message: "",
    type: "info",
  });

  const loadInvoice = useCallback(async () => {
    try {
      setLoading(true);
      const invoiceData = await firebaseService.getInvoiceById(invoiceId);
      setInvoice(invoiceData);
    } catch (error) {
      console.error("Error loading invoice:", error);
    } finally {
      setLoading(false);
    }
  }, [invoiceId]);

  useEffect(() => {
    if (invoiceId) {
      loadInvoice();
    }
  }, [invoiceId, loadInvoice]);

  const handleEditDate = () => {
    if (!invoice) return;

    const currentDate =
      invoice.invoice_date instanceof Date
        ? invoice.invoice_date
        : new Date(invoice.invoice_date);
    setSelectedDate(currentDate);
    setShowDateModal(true);
  };

  const handleSaveDate = async () => {
    if (!invoice) return;

    setSaving(true);

    try {
      await firebaseService.updateInvoiceDate(invoiceId, selectedDate);

      setInvoice({ ...invoice, invoice_date: selectedDate });
      setShowDateModal(false);

      setAlertConfig({
        title: "Sucesso",
        message: "Data atualizada com sucesso!",
        type: "success",
      });
      setShowAlert(true);
    } catch {
      setAlertConfig({
        title: "Erro",
        message: "Não foi possível atualizar a data",
        type: "error",
      });
      setShowAlert(true);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <ScreenContainer
        backgroundColor={theme.background}
        statusBarStyle={theme.statusBar}
        hideStatusBar={true}
      >
        <View style={styles.loadingContainer}>
          <FluidLoader size={100} />
          <Text style={[styles.loadingText, { color: theme.textSecondary }]}>
            Carregando detalhes...
          </Text>
        </View>
      </ScreenContainer>
    );
  }

  if (!invoice) {
    return (
      <ScreenContainer
        backgroundColor={theme.background}
        statusBarStyle={theme.statusBar}
        hideStatusBar={true}
      >
        <View style={styles.errorContainer}>
          <View
            style={[
              styles.errorIconContainer,
              { backgroundColor: `${theme.error}15` },
            ]}
          >
            <Ionicons name="document-outline" size={48} color={theme.error} />
          </View>
          <Text style={[styles.errorTitle, { color: theme.text }]}>
            Nota não encontrada
          </Text>
          <Text style={[styles.errorText, { color: theme.textSecondary }]}>
            A nota fiscal solicitada não foi encontrada ou foi removida.
          </Text>
          <TouchableOpacity
            style={[styles.backButton, { backgroundColor: theme.primary }]}
            onPress={() => router.back()}
            activeOpacity={0.8}
          >
            <Ionicons name="arrow-back" size={20} color="#FFF" />
            <Text style={styles.backButtonText}>Voltar</Text>
          </TouchableOpacity>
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
          style={[
            styles.headerButton,
            { backgroundColor: theme.backgroundTertiary },
          ]}
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={24} color={theme.text} />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text
            style={[styles.headerTitle, { color: theme.text }]}
            allowFontScaling={false}
          >
            Detalhes da Compra
          </Text>
          <Text
            style={[styles.headerSubtitle, { color: theme.textSecondary }]}
            numberOfLines={1}
            allowFontScaling={false}
          >
            NF-e: {invoice.invoice_number}
          </Text>
        </View>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {}
        <View
          style={[styles.card, { backgroundColor: theme.backgroundSecondary }]}
        >
          <View style={styles.cardHeader}>
            <View
              style={[
                styles.iconBadge,
                { backgroundColor: `${theme.primary}15` },
              ]}
            >
              <Ionicons name="storefront" size={24} color={theme.primary} />
            </View>
            <Text style={[styles.cardTitle, { color: theme.text }]}>
              Informações da Loja
            </Text>
          </View>

          <View style={styles.storeInfo}>
            <Text
              style={[styles.storeName, { color: theme.text }]}
              numberOfLines={2}
              allowFontScaling={false}
            >
              {invoice.store_name}
            </Text>
            {invoice.store_cnpj ? (
              <View style={styles.infoRow}>
                <Ionicons
                  name="business"
                  size={16}
                  color={theme.textSecondary}
                />
                <Text
                  style={[styles.infoText, { color: theme.textSecondary }]}
                  allowFontScaling={false}
                >
                  CNPJ: {invoice.store_cnpj}
                </Text>
              </View>
            ) : null}
            {invoice.store_address ? (
              <View style={styles.infoRow}>
                <Ionicons
                  name="location"
                  size={16}
                  color={theme.textSecondary}
                />
                <Text
                  style={[styles.infoText, { color: theme.textSecondary }]}
                  numberOfLines={2}
                  allowFontScaling={false}
                >
                  {invoice.store_address}
                </Text>
              </View>
            ) : null}
          </View>
        </View>

        {}
        <View
          style={[styles.card, { backgroundColor: theme.backgroundSecondary }]}
        >
          <View style={styles.cardHeader}>
            <View
              style={[
                styles.iconBadge,
                { backgroundColor: `${theme.success}15` },
              ]}
            >
              <Ionicons name="cash" size={24} color={theme.success} />
            </View>
            <Text style={[styles.cardTitle, { color: theme.text }]}>
              Resumo Financeiro
            </Text>
          </View>

          {invoice.discounts && invoice.discounts > 0 ? (
            <View style={styles.discountSection}>
              <DiscountIndicator
                amount={invoice.discounts}
                variant="badge"
                size="medium"
                showPercentage={true}
                originalAmount={invoice.total_amount + invoice.discounts}
              />
            </View>
          ) : null}

          <View style={styles.financialSummary}>
            <View style={styles.summaryRow}>
              <Text
                style={[styles.summaryLabel, { color: theme.textSecondary }]}
                allowFontScaling={false}
              >
                Subtotal
              </Text>
              <Text
                style={[styles.summaryValue, { color: theme.text }]}
                allowFontScaling={false}
              >
                {firebaseService.formatCurrency(
                  invoice.total_amount - (invoice.taxes || 0)
                )}
              </Text>
            </View>
            {invoice.taxes && invoice.taxes > 0 ? (
              <View style={styles.summaryRow}>
                <Text
                  style={[styles.summaryLabel, { color: theme.textSecondary }]}
                  allowFontScaling={false}
                >
                  Impostos
                </Text>
                <Text
                  style={[styles.summaryValue, { color: theme.text }]}
                  allowFontScaling={false}
                >
                  {firebaseService.formatCurrency(invoice.taxes)}
                </Text>
              </View>
            ) : null}
            <View
              style={[styles.totalSummaryRow, { borderTopColor: theme.border }]}
            >
              <Text
                style={[styles.totalSummaryLabel, { color: theme.text }]}
                allowFontScaling={false}
              >
                Total
              </Text>
              <Text
                style={[styles.totalSummaryValue, { color: theme.success }]}
                allowFontScaling={false}
              >
                {firebaseService.formatCurrency(invoice.total_amount)}
              </Text>
            </View>
          </View>
        </View>

        {}
        <View
          style={[styles.card, { backgroundColor: theme.backgroundSecondary }]}
        >
          <View style={styles.cardHeader}>
            <View
              style={[
                styles.iconBadge,
                { backgroundColor: `${theme.primary}15` },
              ]}
            >
              <Ionicons name="calendar" size={24} color={theme.primary} />
            </View>
            <Text style={[styles.cardTitle, { color: theme.text }]}>
              Informações de Data
            </Text>
          </View>

          <View style={styles.dateInfo}>
            <View style={styles.dateRow}>
              <View style={styles.dateLeft}>
                <Text
                  style={[styles.dateLabel, { color: theme.textSecondary }]}
                  allowFontScaling={false}
                >
                  Data de Emissão
                </Text>
                <Text
                  style={[styles.dateValue, { color: theme.text }]}
                  allowFontScaling={false}
                >
                  {DateService.formatForDisplay(invoice.invoice_date, false)}
                </Text>
              </View>
              <TouchableOpacity
                style={[
                  styles.editButton,
                  { backgroundColor: `${theme.primary}15` },
                ]}
                onPress={handleEditDate}
                activeOpacity={0.7}
              >
                <Ionicons name="pencil" size={18} color={theme.primary} />
              </TouchableOpacity>
            </View>

            <View style={[styles.divider, { backgroundColor: theme.border }]} />

            <View style={styles.dateRow}>
              <View style={styles.dateLeft}>
                <Text
                  style={[styles.dateLabel, { color: theme.textSecondary }]}
                >
                  Data de Escaneamento
                </Text>
                <Text style={[styles.dateValue, { color: theme.text }]}>
                  {DateService.formatForDisplay(invoice.scanned_at, true)}
                </Text>
                <Text style={[styles.relativeTime, { color: theme.primary }]}>
                  {DateService.getRelativeTime(invoice.scanned_at)}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {}
        <View
          style={[styles.card, { backgroundColor: theme.backgroundSecondary }]}
        >
          <View style={styles.cardHeader}>
            <View
              style={[
                styles.iconBadge,
                { backgroundColor: `${theme.primary}15` },
              ]}
            >
              <Ionicons name="basket" size={24} color={theme.primary} />
            </View>
            <View style={styles.productsHeaderText}>
              <Text style={[styles.cardTitle, { color: theme.text }]}>
                Produtos
              </Text>
              <View
                style={[
                  styles.itemCount,
                  { backgroundColor: `${theme.primary}15` },
                ]}
              >
                <Text style={[styles.itemCountText, { color: theme.primary }]}>
                  {invoice.items.length}
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.productsList}>
            {invoice.items.map((item, index) => (
              <ProductItem key={index} item={item} index={index} />
            ))}
          </View>
        </View>

        {}
        {invoice.protocol || invoice.access_key || invoice.series ? (
          <View
            style={[
              styles.card,
              { backgroundColor: theme.backgroundSecondary },
            ]}
          >
            <View style={styles.cardHeader}>
              <View
                style={[
                  styles.iconBadge,
                  { backgroundColor: `${theme.textSecondary}15` },
                ]}
              >
                <Ionicons
                  name="information-circle"
                  size={24}
                  color={theme.textSecondary}
                />
              </View>
              <Text style={[styles.cardTitle, { color: theme.text }]}>
                Detalhes Técnicos
              </Text>
            </View>

            <View style={styles.technicalInfo}>
              {invoice.series ? (
                <View style={styles.technicalRow}>
                  <Text
                    style={[
                      styles.technicalLabel,
                      { color: theme.textSecondary },
                    ]}
                  >
                    Série
                  </Text>
                  <Text style={[styles.technicalValue, { color: theme.text }]}>
                    {invoice.series}
                  </Text>
                </View>
              ) : null}
              {invoice.protocol ? (
                <View style={styles.technicalRow}>
                  <Text
                    style={[
                      styles.technicalLabel,
                      { color: theme.textSecondary },
                    ]}
                  >
                    Protocolo
                  </Text>
                  <Text
                    style={[styles.technicalValue, { color: theme.text }]}
                    numberOfLines={1}
                  >
                    {invoice.protocol}
                  </Text>
                </View>
              ) : null}
              {invoice.access_key ? (
                <View style={styles.technicalRow}>
                  <Text
                    style={[
                      styles.technicalLabel,
                      { color: theme.textSecondary },
                    ]}
                  >
                    Chave de Acesso
                  </Text>
                  <Text
                    style={[styles.technicalValue, { color: theme.text }]}
                    numberOfLines={2}
                  >
                    {invoice.access_key}
                  </Text>
                </View>
              ) : null}
            </View>
          </View>
        ) : null}
      </ScrollView>

      {}
      <Modal
        visible={showDateModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowDateModal(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowDateModal(false)}
        >
          <TouchableOpacity
            style={[
              styles.modalContent,
              { backgroundColor: theme.backgroundSecondary },
            ]}
            activeOpacity={1}
            onPress={() => {}}
          >
            <View
              style={[styles.modalHeader, { borderBottomColor: theme.border }]}
            >
              <View
                style={[
                  styles.modalIconBadge,
                  { backgroundColor: `${theme.primary}15` },
                ]}
              >
                <Ionicons name="calendar" size={24} color={theme.primary} />
              </View>
              <Text style={[styles.modalTitle, { color: theme.text }]}>
                Editar Data de Emissão
              </Text>
            </View>

            <View style={styles.modalBody}>
              <Text style={[styles.inputLabel, { color: theme.textSecondary }]}>
                Selecione a data
              </Text>

              {Platform.OS === "android" ? (
                <TouchableOpacity
                  style={[
                    styles.dateButton,
                    {
                      backgroundColor: theme.background,
                      borderColor: theme.border,
                    },
                  ]}
                  onPress={() => setShowDatePicker(true)}
                >
                  <Ionicons
                    name="calendar-outline"
                    size={20}
                    color={theme.primary}
                  />
                  <Text style={[styles.dateButtonText, { color: theme.text }]}>
                    {selectedDate.toLocaleDateString("pt-BR")}
                  </Text>
                </TouchableOpacity>
              ) : (
                <View
                  style={[
                    styles.datePickerContainer,
                    {
                      backgroundColor: theme.background,
                      borderColor: theme.border,
                    },
                  ]}
                >
                  <DateTimePicker
                    value={selectedDate}
                    mode="date"
                    display="spinner"
                    onChange={(event, date) => {
                      if (date) {
                        setSelectedDate(date);
                      }
                    }}
                    locale="pt-BR"
                    maximumDate={new Date()}
                    textColor={theme.text}
                    style={styles.datePicker}
                  />
                </View>
              )}
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[
                  styles.modalButton,
                  styles.cancelButton,
                  { backgroundColor: theme.backgroundTertiary },
                ]}
                onPress={() => setShowDateModal(false)}
                activeOpacity={0.8}
              >
                <Text style={[styles.cancelButtonText, { color: theme.text }]}>
                  Cancelar
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.modalButton,
                  styles.saveButton,
                  { backgroundColor: theme.primary },
                ]}
                onPress={handleSaveDate}
                disabled={saving}
                activeOpacity={0.8}
              >
                <Text style={styles.saveButtonText}>
                  {saving ? "Salvando..." : "Salvar"}
                </Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      {}
      {Platform.OS === "android" && showDatePicker && (
        <DateTimePicker
          value={selectedDate}
          mode="date"
          display="default"
          onChange={(event, date) => {
            setShowDatePicker(false);
            if (date && event.type === "set") {
              setSelectedDate(date);
            }
          }}
          locale="pt-BR"
          maximumDate={new Date()}
        />
      )}

      {}
      <CustomAlert
        visible={showAlert}
        title={alertConfig.title}
        message={alertConfig.message}
        type={alertConfig.type}
        onClose={() => setShowAlert(false)}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 40,
    gap: 24,
  },
  loadingText: {
    fontSize: 16,
    fontWeight: "500",
  },

  errorContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 40,
    gap: 16,
  },
  errorIconContainer: {
    width: 96,
    height: 96,
    borderRadius: 48,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 8,
  },
  errorTitle: {
    fontSize: 24,
    fontWeight: "700",
    textAlign: "center",
  },
  errorText: {
    fontSize: 16,
    textAlign: "center",
    lineHeight: 24,
    marginBottom: 8,
  },
  backButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 12,
  },
  backButtonText: {
    color: "#FFF",
    fontSize: 16,
    fontWeight: "600",
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  headerButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
  },
  headerCenter: {
    flex: 1,
    alignItems: "center",
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: "700",
  },
  headerSubtitle: {
    fontSize: 13,
    marginTop: 2,
  },

  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    gap: 16,
  },

  card: {
    borderRadius: 16,
    padding: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 20,
  },
  iconBadge: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: "center",
    alignItems: "center",
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "700",
  },

  storeInfo: {
    gap: 12,
  },
  storeName: {
    fontSize: 17,
    fontWeight: "700",
    marginBottom: 4,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
  },
  infoText: {
    fontSize: 13,
    flex: 1,
    lineHeight: 20,
  },

  discountSection: {
    marginBottom: 16,
  },
  financialSummary: {
    gap: 12,
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  summaryLabel: {
    fontSize: 13,
    fontWeight: "500",
  },
  summaryValue: {
    fontSize: 13,
    fontWeight: "600",
  },
  totalSummaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: 16,
    marginTop: 8,
    borderTopWidth: 1,
  },
  totalSummaryLabel: {
    fontSize: 15,
    fontWeight: "700",
  },
  totalSummaryValue: {
    fontSize: 20,
    fontWeight: "800",
  },

  dateInfo: {
    gap: 16,
  },
  dateRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  dateLeft: {
    flex: 1,
  },
  dateLabel: {
    fontSize: 13,
    fontWeight: "500",
    marginBottom: 6,
  },
  dateValue: {
    fontSize: 14,
    fontWeight: "600",
  },
  relativeTime: {
    fontSize: 13,
    fontWeight: "500",
    marginTop: 4,
    fontStyle: "italic",
  },
  editButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
  },
  divider: {
    height: 1,
    marginVertical: 8,
  },

  productsHeaderText: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flex: 1,
  },
  itemCount: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  itemCountText: {
    fontSize: 14,
    fontWeight: "700",
  },
  productsList: {
    gap: 12,
  },
  productItem: {
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
  },
  productHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 12,
    gap: 12,
  },
  productInfo: {
    flex: 1,
  },
  productName: {
    fontSize: 15,
    fontWeight: "600",
    lineHeight: 20,
    marginBottom: 4,
  },
  productCode: {
    fontSize: 12,
    fontWeight: "500",
  },
  categoryBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
  },
  categoryText: {
    fontSize: 11,
    fontWeight: "700",
  },
  productDetails: {
    gap: 8,
  },
  detailRow: {
    flexDirection: "row",
    gap: 16,
  },
  detailItem: {
    flex: 1,
  },
  detailLabel: {
    fontSize: 12,
    fontWeight: "500",
    marginBottom: 4,
  },
  detailValue: {
    fontSize: 14,
    fontWeight: "600",
  },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: 12,
    marginTop: 8,
    borderTopWidth: 1,
  },
  totalLabel: {
    fontSize: 13,
    fontWeight: "600",
  },
  totalValue: {
    fontSize: 16,
    fontWeight: "700",
  },

  technicalInfo: {
    gap: 12,
  },
  technicalRow: {
    gap: 6,
  },
  technicalLabel: {
    fontSize: 13,
    fontWeight: "500",
  },
  technicalValue: {
    fontSize: 14,
    fontWeight: "600",
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.6)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalContent: {
    width: "100%",
    maxWidth: 400,
    borderRadius: 20,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 24,
    elevation: 8,
  },
  modalHeader: {
    alignItems: "center",
    padding: 24,
    paddingBottom: 20,
    borderBottomWidth: 1,
    gap: 12,
  },
  modalIconBadge: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: "center",
    alignItems: "center",
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "700",
    textAlign: "center",
  },
  modalBody: {
    padding: 24,
    gap: 12,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 4,
  },
  dateButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  dateButtonText: {
    fontSize: 16,
    fontWeight: "500",
  },
  datePickerContainer: {
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 8,
    overflow: "hidden",
  },
  datePicker: {
    width: "100%",
    height: 180,
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    fontWeight: "500",
  },
  modalActions: {
    flexDirection: "row",
    gap: 12,
    padding: 20,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
  },
  cancelButton: {},
  cancelButtonText: {
    fontSize: 16,
    fontWeight: "600",
  },
  saveButton: {},
  saveButtonText: {
    color: "#FFF",
    fontSize: 16,
    fontWeight: "700",
  },
});
