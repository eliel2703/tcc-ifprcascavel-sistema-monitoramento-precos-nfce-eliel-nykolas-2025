"use client";

import { Ionicons } from "@expo/vector-icons";
import DateTimePicker from "@react-native-community/datetimepicker";
import { useEffect, useState } from "react";
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useTheme } from "../../context/ThemeContext";
import {
  firebaseService,
  type InvoiceFilters,
} from "../../services/firebaseService";
import Button from "./Button";

interface InvoiceFiltersModalProps {
  visible: boolean;
  filters: InvoiceFilters;
  onApply: (filters: InvoiceFilters) => void;
  onClose: () => void;
  onClear: () => void;
}

export default function InvoiceFiltersModal({
  visible,
  filters,
  onApply,
  onClose,
  onClear,
}: InvoiceFiltersModalProps) {
  const { theme } = useTheme();
  const [localFilters, setLocalFilters] = useState<InvoiceFilters>(filters);
  const [showDateFromPicker, setShowDateFromPicker] = useState(false);
  const [showDateToPicker, setShowDateToPicker] = useState(false);

  useEffect(() => {
    setLocalFilters(filters);
  }, [filters]);

  const handleApply = () => {
    onApply(localFilters);
  };

  const handleClear = () => {
    setLocalFilters({
      sortBy: "scanned_at",
      sortOrder: "desc",
    });
    onClear();
  };

  const updateFilter = (key: keyof InvoiceFilters, value: any) => {
    setLocalFilters((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  const formatCurrencyInput = (value: string) => {

    const numericValue = value.replace(/[^\d,.]/g, "");
    return numericValue;
  };

  const parseCurrencyInput = (value: string): number | undefined => {
    if (!value) return undefined;

    const numericValue = Number.parseFloat(value.replace(",", "."));
    return isNaN(numericValue) ? undefined : numericValue;
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View style={[styles.container, { backgroundColor: theme.background }]}>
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
          <TouchableOpacity onPress={onClose}>
            <Ionicons name="close" size={24} color={theme.text} />
          </TouchableOpacity>
          <Text style={[styles.title, { color: theme.text }]}>Filtros</Text>
          <TouchableOpacity onPress={handleClear}>
            <Text style={[styles.clearText, { color: theme.primary }]}>
              Limpar
            </Text>
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              Período de Escaneamento
            </Text>

            <View style={styles.dateRow}>
              <View style={styles.dateField}>
                <Text style={[styles.fieldLabel, { color: theme.text }]}>
                  Data Inicial
                </Text>
                <TouchableOpacity
                  style={[
                    styles.dateButton,
                    {
                      backgroundColor: theme.backgroundSecondary,
                      borderColor: theme.border,
                    },
                  ]}
                  onPress={() => setShowDateFromPicker(true)}
                >
                  <Text style={[styles.dateButtonText, { color: theme.text }]}>
                    {localFilters.dateFrom
                      ? firebaseService.formatDate(localFilters.dateFrom)
                      : "Selecionar"}
                  </Text>
                  <Ionicons
                    name="calendar-outline"
                    size={20}
                    color={theme.textSecondary}
                  />
                </TouchableOpacity>
              </View>

              <View style={styles.dateField}>
                <Text style={[styles.fieldLabel, { color: theme.text }]}>
                  Data Final
                </Text>
                <TouchableOpacity
                  style={[
                    styles.dateButton,
                    {
                      backgroundColor: theme.backgroundSecondary,
                      borderColor: theme.border,
                    },
                  ]}
                  onPress={() => setShowDateToPicker(true)}
                >
                  <Text style={[styles.dateButtonText, { color: theme.text }]}>
                    {localFilters.dateTo
                      ? firebaseService.formatDate(localFilters.dateTo)
                      : "Selecionar"}
                  </Text>
                  <Ionicons
                    name="calendar-outline"
                    size={20}
                    color={theme.textSecondary}
                  />
                </TouchableOpacity>
              </View>
            </View>
          </View>

          {}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              Valor Total
            </Text>

            <View style={styles.amountRow}>
              <View style={styles.amountField}>
                <Text style={[styles.fieldLabel, { color: theme.text }]}>
                  Valor Mínimo
                </Text>
                <TextInput
                  style={[
                    styles.input,
                    {
                      backgroundColor: theme.backgroundSecondary,
                      borderColor: theme.border,
                      color: theme.text,
                    },
                  ]}
                  placeholder="R$ 0,00"
                  placeholderTextColor={theme.textSecondary}
                  value={
                    localFilters.minAmount?.toString().replace(".", ",") || ""
                  }
                  onChangeText={(text) => {
                    const formatted = formatCurrencyInput(text);
                    updateFilter("minAmount", parseCurrencyInput(formatted));
                  }}
                  keyboardType="numeric"
                />
              </View>

              <View style={styles.amountField}>
                <Text style={[styles.fieldLabel, { color: theme.text }]}>
                  Valor Máximo
                </Text>
                <TextInput
                  style={[
                    styles.input,
                    {
                      backgroundColor: theme.backgroundSecondary,
                      borderColor: theme.border,
                      color: theme.text,
                    },
                  ]}
                  placeholder="R$ 999,99"
                  placeholderTextColor={theme.textSecondary}
                  value={
                    localFilters.maxAmount?.toString().replace(".", ",") || ""
                  }
                  onChangeText={(text) => {
                    const formatted = formatCurrencyInput(text);
                    updateFilter("maxAmount", parseCurrencyInput(formatted));
                  }}
                  keyboardType="numeric"
                />
              </View>
            </View>
          </View>

          {}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              Quantidade de Itens
            </Text>

            <View style={styles.amountRow}>
              <View style={styles.amountField}>
                <Text style={[styles.fieldLabel, { color: theme.text }]}>
                  Mínimo de Itens
                </Text>
                <TextInput
                  style={[
                    styles.input,
                    {
                      backgroundColor: theme.backgroundSecondary,
                      borderColor: theme.border,
                      color: theme.text,
                    },
                  ]}
                  placeholder="1"
                  placeholderTextColor={theme.textSecondary}
                  value={localFilters.minItems?.toString() || ""}
                  onChangeText={(text) => {
                    const value = Number.parseInt(text) || undefined;
                    updateFilter("minItems", value);
                  }}
                  keyboardType="numeric"
                />
              </View>

              <View style={styles.amountField}>
                <Text style={[styles.fieldLabel, { color: theme.text }]}>
                  Máximo de Itens
                </Text>
                <TextInput
                  style={[
                    styles.input,
                    {
                      backgroundColor: theme.backgroundSecondary,
                      borderColor: theme.border,
                      color: theme.text,
                    },
                  ]}
                  placeholder="100"
                  placeholderTextColor={theme.textSecondary}
                  value={localFilters.maxItems?.toString() || ""}
                  onChangeText={(text) => {
                    const value = Number.parseInt(text) || undefined;
                    updateFilter("maxItems", value);
                  }}
                  keyboardType="numeric"
                />
              </View>
            </View>
          </View>

          {}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              Nome da Loja
            </Text>
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: theme.backgroundSecondary,
                  borderColor: theme.border,
                  color: theme.text,
                },
              ]}
              placeholder="Digite o nome da loja"
              placeholderTextColor={theme.textSecondary}
              value={localFilters.storeName || ""}
              onChangeText={(text) =>
                updateFilter("storeName", text || undefined)
              }
            />
          </View>

          {}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              Ordenação
            </Text>

            <View style={styles.sortSection}>
              <Text style={[styles.fieldLabel, { color: theme.text }]}>
                Ordenar por:
              </Text>
              <View style={styles.sortOptions}>
                {[
                  { key: "scanned_at", label: "Data de Escaneamento" },
                  { key: "invoice_date", label: "Data da Nota Fiscal" },
                  { key: "total_amount", label: "Valor Total" },
                  { key: "items_count", label: "Quantidade de Itens" },
                ].map((option) => (
                  <TouchableOpacity
                    key={option.key}
                    style={[
                      styles.sortOption,
                      {
                        backgroundColor: theme.backgroundSecondary,
                        borderColor: theme.border,
                      },
                      localFilters.sortBy === option.key && {
                        backgroundColor: theme.primary,
                        borderColor: theme.primary,
                      },
                    ]}
                    onPress={() => updateFilter("sortBy", option.key)}
                  >
                    <Text
                      style={[
                        styles.sortOptionText,
                        { color: theme.text },
                        localFilters.sortBy === option.key &&
                          styles.sortOptionTextActive,
                      ]}
                    >
                      {option.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={styles.sortSection}>
              <Text style={[styles.fieldLabel, { color: theme.text }]}>
                Ordem:
              </Text>
              <View style={styles.sortOrderRow}>
                <TouchableOpacity
                  style={[
                    styles.sortOrderOption,
                    {
                      backgroundColor: theme.backgroundSecondary,
                      borderColor: theme.border,
                    },
                    localFilters.sortOrder === "desc" && {
                      backgroundColor: theme.primary,
                      borderColor: theme.primary,
                    },
                  ]}
                  onPress={() => updateFilter("sortOrder", "desc")}
                >
                  <Ionicons
                    name="arrow-down"
                    size={16}
                    color={
                      localFilters.sortOrder === "desc"
                        ? "#FFFFFF"
                        : theme.textSecondary
                    }
                  />
                  <Text
                    style={[
                      styles.sortOrderText,
                      { color: theme.textSecondary },
                      localFilters.sortOrder === "desc" &&
                        styles.sortOrderTextActive,
                    ]}
                  >
                    Decrescente
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.sortOrderOption,
                    {
                      backgroundColor: theme.backgroundSecondary,
                      borderColor: theme.border,
                    },
                    localFilters.sortOrder === "asc" && {
                      backgroundColor: theme.primary,
                      borderColor: theme.primary,
                    },
                  ]}
                  onPress={() => updateFilter("sortOrder", "asc")}
                >
                  <Ionicons
                    name="arrow-up"
                    size={16}
                    color={
                      localFilters.sortOrder === "asc"
                        ? "#FFFFFF"
                        : theme.textSecondary
                    }
                  />
                  <Text
                    style={[
                      styles.sortOrderText,
                      { color: theme.textSecondary },
                      localFilters.sortOrder === "asc" &&
                        styles.sortOrderTextActive,
                    ]}
                  >
                    Crescente
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </ScrollView>

        {}
        <View
          style={[
            styles.footer,
            {
              backgroundColor: theme.backgroundSecondary,
              borderTopColor: theme.border,
            },
          ]}
        >
          <Button
            title="Aplicar Filtros"
            onPress={handleApply}
            variant="primary"
          />
        </View>

        {}
        {showDateFromPicker && (
          <DateTimePicker
            value={localFilters.dateFrom || new Date()}
            mode="date"
            display="default"
            onChange={(event, selectedDate) => {
              setShowDateFromPicker(false);
              if (selectedDate) {
                updateFilter("dateFrom", selectedDate);
              }
            }}
          />
        )}

        {showDateToPicker && (
          <DateTimePicker
            value={localFilters.dateTo || new Date()}
            mode="date"
            display="default"
            onChange={(event, selectedDate) => {
              setShowDateToPicker(false);
              if (selectedDate) {
                updateFilter("dateTo", selectedDate);
              }
            }}
          />
        )}
      </View>
    </Modal>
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
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  title: {
    fontSize: 18,
    fontWeight: "600",
  },
  clearText: {
    fontSize: 16,
    fontWeight: "500",
  },
  content: {
    flex: 1,
    padding: 20,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 12,
  },
  fieldLabel: {
    fontSize: 14,
    fontWeight: "500",
    marginBottom: 8,
  },
  dateRow: {
    flexDirection: "row",
    gap: 12,
  },
  dateField: {
    flex: 1,
  },
  dateButton: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  dateButtonText: {
    fontSize: 14,
  },
  amountRow: {
    flexDirection: "row",
    gap: 12,
  },
  amountField: {
    flex: 1,
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 14,
  },
  sortSection: {
    marginBottom: 16,
  },
  sortOptions: {
    gap: 8,
  },
  sortOption: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  sortOptionActive: {

  },
  sortOptionText: {
    fontSize: 14,
    textAlign: "center",
  },
  sortOptionTextActive: {
    color: "#FFFFFF",
    fontWeight: "500",
  },
  sortOrderRow: {
    flexDirection: "row",
    gap: 12,
  },
  sortOrderOption: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 12,
    gap: 8,
  },
  sortOrderOptionActive: {

  },
  sortOrderText: {
    fontSize: 14,
  },
  sortOrderTextActive: {
    color: "#FFFFFF",
    fontWeight: "500",
  },
  footer: {
    padding: 20,
    borderTopWidth: 1,
  },
});
