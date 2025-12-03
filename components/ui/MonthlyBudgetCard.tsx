import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useState } from "react";
import {
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useTheme } from "../../context/ThemeContext";

interface MonthlyBudgetCardProps {
  currentSpent: number;
  budgetLimit: number;
  onUpdateBudget?: (newBudget: number) => void;
}

function MonthlyBudgetCardComponent({
  currentSpent,
  budgetLimit,
  onUpdateBudget,
}: MonthlyBudgetCardProps) {
  const { theme } = useTheme();
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [newBudget, setNewBudget] = useState(budgetLimit.toString());

  useEffect(() => {
    setNewBudget(budgetLimit.toString());
  }, [budgetLimit]);

  const handleOpenModal = () => {
    setNewBudget(budgetLimit.toString());
    setIsModalVisible(true);
  };

  const percentage = budgetLimit > 0 ? (currentSpent / budgetLimit) * 100 : 0;
  const remaining = Math.max(0, budgetLimit - currentSpent);

  const getStatusColor = () => {
    if (percentage >= 90) return "#EF4444";
    if (percentage >= 70) return "#FFA500";
    if (percentage >= 50) return "#FFD700";
    return "#10B981";
  };

  const statusColor = getStatusColor();

  const handleSaveBudget = () => {
    const cleanedBudget = newBudget.trim().replace(",", ".");
    const budget = parseFloat(cleanedBudget);

    if (!isNaN(budget) && budget >= 0 && onUpdateBudget) {
      onUpdateBudget(budget);
      setIsModalVisible(false);
    }
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("pt-BR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);
  };

  return (
    <>
      <View
        style={[styles.card, { backgroundColor: theme.backgroundSecondary }]}
      >
        {}
        <View style={styles.header}>
          <Text
            style={[styles.title, { color: theme.text }]}
            numberOfLines={1}
            allowFontScaling={false}
          >
            Orçamento Mensal
          </Text>
          <TouchableOpacity
            onPress={handleOpenModal}
            style={[styles.editButton, { backgroundColor: theme.primaryLight }]}
            activeOpacity={0.7}
          >
            <Ionicons name="create-outline" size={22} color={theme.primary} />
          </TouchableOpacity>
        </View>

        {}
        <View style={styles.mainValues}>
          <View style={styles.valueRow}>
            <Text
              style={[styles.valueLabel, { color: theme.textSecondary }]}
              numberOfLines={1}
              allowFontScaling={false}
            >
              Gasto
            </Text>
            <Text
              style={[styles.valueAmount, { color: statusColor }]}
              numberOfLines={1}
              ellipsizeMode="tail"
              allowFontScaling={false}
            >
              R$ {formatCurrency(currentSpent)}
            </Text>
          </View>
          <View style={[styles.divider, { backgroundColor: theme.border }]} />
          <View style={styles.valueRow}>
            <Text
              style={[styles.valueLabel, { color: theme.textSecondary }]}
              numberOfLines={1}
              allowFontScaling={false}
            >
              Limite
            </Text>
            <Text
              style={[styles.valueAmount, { color: theme.text }]}
              numberOfLines={1}
              ellipsizeMode="tail"
              allowFontScaling={false}
            >
              R$ {formatCurrency(budgetLimit)}
            </Text>
          </View>
        </View>

        {}
        <View style={styles.progressSection}>
          <View
            style={[
              styles.progressBar,
              { backgroundColor: theme.backgroundTertiary },
            ]}
          >
            <View
              style={[
                styles.progressFill,
                {
                  width: `${Math.min(percentage, 100)}%`,
                  backgroundColor: statusColor,
                },
              ]}
            />
          </View>
          <Text
            style={[styles.percentageText, { color: statusColor }]}
            allowFontScaling={false}
          >
            {Math.min(percentage, 100).toFixed(0)}%
          </Text>
        </View>

        {}
        <View
          style={[
            styles.remainingSection,
            { backgroundColor: theme.background },
          ]}
        >
          <Text
            style={[styles.remainingLabel, { color: theme.textSecondary }]}
            allowFontScaling={false}
          >
            {remaining > 0 ? "Disponível" : "Acima do limite"}
          </Text>
          <Text
            style={[
              styles.remainingValue,
              { color: remaining >= 0 ? theme.success : theme.error },
            ]}
          >
            R$ {formatCurrency(Math.abs(remaining))}
          </Text>
        </View>
      </View>

      {}
      <Modal
        visible={isModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setIsModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalContent,
              { backgroundColor: theme.backgroundSecondary },
            ]}
          >
            <Text style={[styles.modalTitle, { color: theme.text }]}>
              Definir Orçamento Mensal
            </Text>

            <View style={styles.inputContainer}>
              <Text style={[styles.inputLabel, { color: theme.text }]}>
                Valor Limite (R$)
              </Text>
              <TextInput
                style={[
                  styles.input,
                  {
                    borderColor: theme.border,
                    color: theme.text,
                    backgroundColor: theme.background,
                  },
                ]}
                value={newBudget}
                onChangeText={setNewBudget}
                keyboardType="decimal-pad"
                placeholder="0,00"
                placeholderTextColor={theme.textSecondary}
              />
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[
                  styles.modalButton,
                  styles.cancelButton,
                  { backgroundColor: theme.backgroundTertiary },
                ]}
                onPress={() => setIsModalVisible(false)}
              >
                <Text
                  style={[
                    styles.cancelButtonText,
                    { color: theme.textSecondary },
                  ]}
                >
                  Cancelar
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.modalButton,
                  styles.saveButton,
                  { backgroundColor: theme.primary },
                ]}
                onPress={handleSaveBudget}
              >
                <Text style={styles.saveButtonText}>Salvar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}


const MonthlyBudgetCard = React.memo(MonthlyBudgetCardComponent);
export default MonthlyBudgetCard;

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    padding: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 3,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  title: {
    fontSize: 18,
    fontWeight: "700",
  },
  editButton: {
    padding: 6,
    borderRadius: 8,
  },
  mainValues: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 20,
  },
  valueRow: {
    flex: 1,
    minWidth: 0,
    paddingHorizontal: 4,
  },
  valueLabel: {
    fontSize: 10,
    marginBottom: 6,
    fontWeight: "500",
  },
  valueAmount: {
    fontSize: 11,
    fontWeight: "700",
  },
  divider: {
    width: 1,
    height: 40,
    marginHorizontal: 12,
  },
  progressSection: {
    marginBottom: 16,
  },
  progressBar: {
    height: 12,
    borderRadius: 6,
    overflow: "hidden",
    marginBottom: 8,
  },
  progressFill: {
    height: "100%",
    borderRadius: 6,
  },
  percentageText: {
    fontSize: 14,
    fontWeight: "700",
    textAlign: "right",
  },
  remainingSection: {
    borderRadius: 12,
    padding: 16,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  remainingLabel: {
    fontSize: 14,
    fontWeight: "500",
  },
  remainingValue: {
    fontSize: 18,
    fontWeight: "700",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalContent: {
    borderRadius: 16,
    padding: 24,
    width: "100%",
    maxWidth: 400,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 20,
    textAlign: "center",
  },
  inputContainer: {
    marginBottom: 24,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: "500",
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
  },
  modalActions: {
    flexDirection: "row",
    gap: 12,
  },
  modalButton: {
    flex: 1,
    padding: 14,
    borderRadius: 8,
    alignItems: "center",
  },
  cancelButton: {},
  cancelButtonText: {
    fontSize: 16,
    fontWeight: "600",
  },
  saveButton: {},
  saveButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#FFFFFF",
  },
});
