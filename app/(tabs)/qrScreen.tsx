

"use client";

import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { CameraView, useCameraPermissions } from "expo-camera";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import Button from "../../components/ui/Button";
import EmptyState from "../../components/ui/EmptyState";
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import ScreenContainer from "../../components/ui/ScreenContainer";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import { invoiceService } from "../../services/invoiceService";
import { firebaseService } from "../../services/firebaseService";
import { logger } from "../../utils/logger";

export default function QRScreen() {
  const { theme } = useTheme();
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [showCamera, setShowCamera] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [lastScannedData, setLastScannedData] = useState<string | null>(null);
  const [apiHealthy, setApiHealthy] = useState<boolean | null>(null);
  const [showListPrompt, setShowListPrompt] = useState(false);
  const [pendingInvoiceData, setPendingInvoiceData] = useState<any>(null);

  console.log("Last scanned:", lastScannedData);

  const [showInvalidQRDialog, setShowInvalidQRDialog] = useState(false);
  const [showServiceUnavailableDialog, setShowServiceUnavailableDialog] =
    useState(false);
  const [showProcessingErrorDialog, setShowProcessingErrorDialog] =
    useState(false);
  const [showConnectionErrorDialog, setShowConnectionErrorDialog] =
    useState(false);
  const [showCameraPermissionDialog, setShowCameraPermissionDialog] =
    useState(false);
  const [showListCreatedDialog, setShowListCreatedDialog] = useState(false);
  const [showListCreationErrorDialog, setShowListCreationErrorDialog] =
    useState(false);
  const [showNoteSavedDialog, setShowNoteSavedDialog] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const { user } = useAuth();

  useEffect(() => {
    if (showCamera && !permission?.granted) {
      requestPermission();
    }
  }, [showCamera, permission, requestPermission]);

  useEffect(() => {
    checkAPIHealth();
  }, []);

  const checkAPIHealth = async () => {
    const healthy = await invoiceService.testAPIHealth();
    setApiHealthy(healthy);
    if (!healthy) {
      console.warn("API is not responding");
    }
  };

  
  const capitalizeProductName = (name: string): string => {
    return name
      .toLowerCase()
      .split(" ")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");
  };

  
  const createAutomaticList = async (invoiceData: any) => {
    if (!user) {
      logger.error("❌ No user found");
      return false;
    }

    if (
      !invoiceData ||
      !invoiceData.items ||
      !Array.isArray(invoiceData.items)
    ) {
      logger.error("❌ Invalid invoice data:", invoiceData);
      return false;
    }

    try {
      const batchTimestamp = Date.now();

      const shoppingListItems = invoiceData.items.map(
        (item: any, index: number) => {
          const uniqueId = `${item.code || "item"}-${batchTimestamp}-${index}`;

          const baseItem: any = {
            id: uniqueId,
            name: capitalizeProductName(item.name || "Produto sem nome"),
            quantity: item.quantity || 1,
            unit: item.unit || "UN",
            estimated_price: item.unit_price || 0,
            category: item.category || "Não Identificado",
            brand: null,
            purchased: false,
            actual_price: item.unit_price || 0,
            notes: null,
          };

          if (item.iconFamily && item.icon) {
            baseItem.iconFamily = item.iconFamily;
            baseItem.icon = item.icon;
          } else {
            baseItem.iconFamily = "Ionicons";
            baseItem.icon = "cart-outline";
          }

          return baseItem;
        }
      );

      const storeName = invoiceData.store_name || "Loja Desconhecida";
      const listName = `${storeName} - ${new Date().toLocaleDateString()}`;

      const listId = await firebaseService.createCustomShoppingList(
        user.uid,
        listName,
        "Lista criada automaticamente a partir da nota fiscal",
        shoppingListItems
      );

      if (listId) {
        await firebaseService.updateShoppingList(listId, {
          iconFamily: "Ionicons",
          icon: "receipt",
        });
      }

      await AsyncStorage.setItem("lists_needs_reload", "true");

      return true;
    } catch (error) {
      logger.error("❌ Error creating shopping list:", error);
      return false;
    }
  };

  const handleBarCodeScanned = async ({ data }: { data: string }) => {
    if (scanned || processing) return;

    setScanned(true);
    setLastScannedData(data);
    setShowCamera(false);

    const invoiceUrl = invoiceService.extractInvoiceUrl(data);

    if (!invoiceUrl) {
      setShowInvalidQRDialog(true);
      return;
    }

    if (apiHealthy === false) {
      setShowServiceUnavailableDialog(true);
      return;
    }

    setProcessing(true);

    try {
      const result = await invoiceService.processInvoice(invoiceUrl, user?.uid);

      if (result.success && result.data && result.firebaseId) {
        logger.info("✅ Invoice processed successfully!");

        await AsyncStorage.setItem("history_needs_reload", "true");

        try {
          const firebaseInvoice = await firebaseService.getInvoiceById(
            result.firebaseId
          );

          if (firebaseInvoice) {
            setPendingInvoiceData(firebaseInvoice);

            setShowListPrompt(true);
          } else {
            setShowNoteSavedDialog(true);
          }
        } catch (fetchError) {
          logger.error("❌ Error fetching invoice from Firebase:", fetchError);
          setShowNoteSavedDialog(true);
        }
      } else {
        setErrorMessage(
          result.error || "Não foi possível processar a nota fiscal."
        );
        setShowProcessingErrorDialog(true);
      }
    } catch (error) {
      logger.error("❌ Unexpected error:", error);
      setShowConnectionErrorDialog(true);
    } finally {
      setProcessing(false);
    }
  };

  const startScanning = async () => {
    if (!permission?.granted) {
      const { granted } = await requestPermission();
      if (!granted) {
        setShowCameraPermissionDialog(true);
        return;
      }
    }
    setShowCamera(true);
    setScanned(false);
    setProcessing(false);
  };

  const stopScanning = () => {
    setShowCamera(false);
    setScanned(false);
    setProcessing(false);
  };

  const handleCreateList = async () => {
    if (!pendingInvoiceData) return;

    setShowListPrompt(false);
    setProcessing(true);

    const success = await createAutomaticList(pendingInvoiceData);

    setProcessing(false);

    setTimeout(() => {
      if (success) {
        setShowListCreatedDialog(true);
      } else {
        setShowListCreationErrorDialog(true);
      }
    }, 100);
  };

  const handleSkipList = () => {
    setShowListPrompt(false);
    setTimeout(() => {
      setShowNoteSavedDialog(true);
    }, 100);
  };

  if (showCamera) {
    if (!permission?.granted) {
      return (
        <ScreenContainer
          backgroundColor={theme.background}
          statusBarStyle={theme.statusBar}
          hideStatusBar={true}
        >
          <View style={styles.content}>
            <View style={styles.permissionContainer}>
              <Ionicons name="camera" size={64} color={theme.textSecondary} />
              <Text style={[styles.permissionTitle, { color: theme.text }]}>
                Permissão da Câmera
              </Text>
              <Text
                style={[styles.permissionText, { color: theme.textSecondary }]}
              >
                Precisamos da permissão da câmera para escanear QR codes
              </Text>
              <Button
                title="Conceder Permissão"
                onPress={requestPermission}
                variant="primary"
              />
              <Button
                title="Cancelar"
                onPress={stopScanning}
                variant="secondary"
                style={styles.cancelButton}
              />
            </View>
          </View>
        </ScreenContainer>
      );
    }

    return (
      <View style={styles.cameraContainer}>
        <CameraView
          style={styles.camera}
          facing="back"
          onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
          barcodeScannerSettings={{
            barcodeTypes: ["qr"],
          }}
        />
        <View style={styles.overlay}>
          <TouchableOpacity style={styles.closeButton} onPress={stopScanning}>
            <Ionicons name="close" size={30} color="white" />
          </TouchableOpacity>

          {apiHealthy !== null && (
            <View
              style={[
                styles.statusIndicator,
                { backgroundColor: apiHealthy ? "#27AE60" : "#E74C3C" },
              ]}
            >
              <Ionicons
                name={apiHealthy ? "checkmark-circle" : "warning"}
                size={16}
                color="white"
              />
              <Text style={styles.statusText}>
                {apiHealthy ? "Serviço Online" : "Serviço Offline"}
              </Text>
            </View>
          )}

          {processing && (
            <View style={styles.processingContainer}>
              <View
                style={[
                  styles.processingCard,
                  { backgroundColor: theme.backgroundSecondary },
                ]}
              >
                <ActivityIndicator size="large" color={theme.primary} />
                <Text style={[styles.processingText, { color: theme.text }]}>
                  Processando nota fiscal...
                </Text>
                <Text
                  style={[
                    styles.processingSubtext,
                    { color: theme.textSecondary },
                  ]}
                >
                  Extraindo dados da SEFAZ
                </Text>
              </View>
            </View>
          )}

          <View style={styles.scanFrame}>
            <View style={[styles.corner, styles.topLeft]} />
            <View style={[styles.corner, styles.topRight]} />
            <View style={[styles.corner, styles.bottomLeft]} />
            <View style={[styles.corner, styles.bottomRight]} />

            {!processing && <View style={styles.scanLine} />}
          </View>

          {!processing && (
            <View style={styles.instructionsContainer}>
              <Text style={styles.instructions}>
                Posicione o QR code da nota fiscal dentro da moldura
              </Text>
              <Text style={styles.subInstructions}>
                O escaneamento será automático
              </Text>
            </View>
          )}

          {scanned && !processing && (
            <TouchableOpacity
              style={styles.retryButton}
              onPress={() => setScanned(false)}
            >
              <Text style={styles.retryButtonText}>Escanear Novamente</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    );
  }

  return (
    <ScreenContainer
      backgroundColor={theme.background}
      statusBarStyle={theme.statusBar}
      hideStatusBar={true}
    >
      <View style={styles.content}>
        {processing && !showCamera ? (
          <View style={styles.loadingOverlay}>
            <View
              style={[
                styles.loadingCard,
                { backgroundColor: theme.backgroundSecondary },
              ]}
            >
              <ActivityIndicator size="large" color={theme.primary} />
              <Text style={[styles.loadingText, { color: theme.text }]}>
                Processando nota fiscal...
              </Text>
              <Text
                style={[styles.loadingSubtext, { color: theme.textSecondary }]}
              >
                Extraindo dados da SEFAZ
              </Text>
            </View>
          </View>
        ) : (
          <View
            style={[
              styles.scannerArea,
              { backgroundColor: theme.backgroundSecondary },
            ]}
          >
            <EmptyState
              icon="qr-code"
              title="Escaneie uma Nota Fiscal"
              subtitle="Aponte a câmera para o QR code da sua nota fiscal para extrair os produtos automaticamente"
              size={120}
            />

            <View style={styles.buttonContainer}>
              <Button
                title="Iniciar Escaneamento"
                onPress={startScanning}
                variant="primary"
              />
            </View>

            <View style={styles.infoContainer}>
              <View style={styles.infoItem}>
                <Ionicons
                  name="checkmark-circle"
                  size={20}
                  color={theme.success}
                />
                <Text style={[styles.infoText, { color: theme.text }]}>
                  Extração automática de produtos
                </Text>
              </View>
              <View style={styles.infoItem}>
                <Ionicons name="time" size={20} color={theme.warning} />
                <Text style={[styles.infoText, { color: theme.text }]}>
                  Histórico de compras organizado
                </Text>
              </View>
            </View>
          </View>
        )}
      </View>

      <ConfirmDialog
        visible={showListPrompt}
        title="Criar Lista de Compras?"
        message={
          pendingInvoiceData
            ? `✅ Nota fiscal salva com sucesso!\n\n` +
              `Loja: ${pendingInvoiceData.store_name || "N/A"}\n` +
              `Total de itens: ${pendingInvoiceData.items?.length || 0}\n` +
              `Valor total: R$ ${(pendingInvoiceData.total_amount || 0).toFixed(
                2
              )}\n\n` +
              `Deseja criar uma lista de compras com estes produtos?`
            : ""
        }
        onConfirm={handleCreateList}
        onCancel={handleSkipList}
        confirmText="Criar Lista"
        cancelText="Não Criar"
      />

      <ConfirmDialog
        visible={showInvalidQRDialog}
        title="QR Code Inválido"
        message="Este QR code não parece ser de uma nota fiscal válida."
        onConfirm={() => {
          setShowInvalidQRDialog(false);
          setScanned(false);
          setLastScannedData(null);
        }}
        confirmText="Tentar Novamente"
      />

      <ConfirmDialog
        visible={showServiceUnavailableDialog}
        title="Serviço Indisponível"
        message="O serviço de processamento está temporariamente indisponível. Tente novamente em alguns minutos."
        onConfirm={() => {
          setShowServiceUnavailableDialog(false);
          setScanned(false);
          setLastScannedData(null);
          checkAPIHealth();
        }}
        confirmText="Tentar Novamente"
      />

      <ConfirmDialog
        visible={showProcessingErrorDialog}
        title="Erro ao Processar"
        message={errorMessage}
        onConfirm={() => {
          setShowProcessingErrorDialog(false);
          setScanned(false);
          setLastScannedData(null);
        }}
        confirmText="Tentar Novamente"
      />

      <ConfirmDialog
        visible={showConnectionErrorDialog}
        title="Erro de Conexão"
        message="Verifique sua conexão com a internet e tente novamente."
        onConfirm={() => {
          setShowConnectionErrorDialog(false);
          setScanned(false);
          setLastScannedData(null);
        }}
        confirmText="Tentar Novamente"
      />

      <ConfirmDialog
        visible={showCameraPermissionDialog}
        title="Permissão Necessária"
        message="Precisamos da permissão da câmera para escanear QR codes."
        onConfirm={() => setShowCameraPermissionDialog(false)}
        confirmText="OK"
      />

      <ConfirmDialog
        visible={showListCreatedDialog}
        title="Lista Criada!"
        message={
          pendingInvoiceData
            ? `Lista criada com ${
                pendingInvoiceData.items?.length || 0
              } produtos da nota fiscal.\n\nVocê pode visualizá-la na aba "Listas".`
            : ""
        }
        onConfirm={() => {
          setShowListCreatedDialog(false);
          setScanned(false);
          setLastScannedData(null);
          setPendingInvoiceData(null);
          stopScanning();
        }}
        confirmText="OK"
      />

      <ConfirmDialog
        visible={showListCreationErrorDialog}
        title="Erro"
        message="Não foi possível criar a lista automaticamente."
        onConfirm={() => {
          setShowListCreationErrorDialog(false);
          setScanned(false);
          setLastScannedData(null);
          setPendingInvoiceData(null);
          stopScanning();
        }}
        confirmText="OK"
      />

      <ConfirmDialog
        visible={showNoteSavedDialog}
        title="Nota Fiscal Salva"
        message="A nota fiscal foi salva no histórico, mas nenhuma lista foi criada."
        onConfirm={() => {
          setShowNoteSavedDialog(false);
          setScanned(false);
          setLastScannedData(null);
          setPendingInvoiceData(null);
          stopScanning();
        }}
        confirmText="OK"
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
    padding: 20,
    paddingBottom: 120,
  },
  loadingOverlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingCard: {
    borderRadius: 16,
    padding: 40,
    alignItems: "center",
    gap: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 5,
  },
  loadingText: {
    fontSize: 18,
    fontWeight: "600",
  },
  loadingSubtext: {
    fontSize: 14,
  },
  scannerArea: {
    flex: 1,
    borderRadius: 16,
    padding: 40,
    justifyContent: "space-between",
  },
  buttonContainer: {
    marginTop: 40,
    alignItems: "center",
    gap: 12,
  },
  apiStatus: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 6,
  },
  apiStatusText: {
    fontSize: 12,
    fontWeight: "500",
  },
  infoContainer: {
    marginTop: 30,
    gap: 16,
  },
  infoItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  infoText: {
    fontSize: 14,
    flex: 1,
  },
  lastScannedContainer: {
    marginTop: 20,
    padding: 16,
    borderRadius: 8,
  },
  lastScannedTitle: {
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 8,
  },
  lastScannedData: {
    fontSize: 12,
    lineHeight: 16,
  },
  permissionContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 40,
  },
  permissionTitle: {
    fontSize: 18,
    fontWeight: "600",
    marginTop: 16,
    marginBottom: 8,
  },
  permissionText: {
    fontSize: 14,
    textAlign: "center",
    marginBottom: 32,
    lineHeight: 20,
  },
  cancelButton: {
    marginTop: 12,
  },
  cameraContainer: {
    flex: 1,
    backgroundColor: "black",
    position: "relative",
  },
  camera: {
    flex: 1,
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  overlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 1,
  },
  closeButton: {
    position: "absolute",
    top: 60,
    right: 20,
    zIndex: 1,
    backgroundColor: "rgba(0,0,0,0.7)",
    borderRadius: 25,
    padding: 12,
  },
  statusIndicator: {
    position: "absolute",
    top: 60,
    left: 20,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 6,
  },
  statusText: {
    color: "white",
    fontSize: 12,
    fontWeight: "500",
  },
  processingContainer: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0,0,0,0.8)",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 10,
  },
  processingCard: {
    borderRadius: 16,
    padding: 32,
    alignItems: "center",
    marginHorizontal: 40,
  },
  processingText: {
    fontSize: 18,
    fontWeight: "600",
    marginTop: 16,
    textAlign: "center",
  },
  processingSubtext: {
    fontSize: 14,
    marginTop: 8,
    textAlign: "center",
  },
  scanFrame: {
    width: 280,
    height: 280,
    position: "relative",
    justifyContent: "center",
    alignItems: "center",
  },
  corner: {
    position: "absolute",
    width: 40,
    height: 40,
    borderColor: "#3498DB",
    borderWidth: 4,
  },
  topLeft: {
    top: 0,
    left: 0,
    borderRightWidth: 0,
    borderBottomWidth: 0,
    borderTopLeftRadius: 8,
  },
  topRight: {
    top: 0,
    right: 0,
    borderLeftWidth: 0,
    borderBottomWidth: 0,
    borderTopRightRadius: 8,
  },
  bottomLeft: {
    bottom: 0,
    left: 0,
    borderRightWidth: 0,
    borderTopWidth: 0,
    borderBottomLeftRadius: 8,
  },
  bottomRight: {
    bottom: 0,
    right: 0,
    borderLeftWidth: 0,
    borderTopWidth: 0,
    borderBottomRightRadius: 8,
  },
  scanLine: {
    width: "80%",
    height: 2,
    backgroundColor: "#3498DB",
    opacity: 0.8,
  },
  instructionsContainer: {
    position: "absolute",
    bottom: 120,
    paddingHorizontal: 40,
    alignItems: "center",
  },
  instructions: {
    color: "white",
    fontSize: 18,
    fontWeight: "600",
    textAlign: "center",
    marginBottom: 8,
  },
  subInstructions: {
    color: "rgba(255,255,255,0.8)",
    fontSize: 14,
    textAlign: "center",
  },
  retryButton: {
    position: "absolute",
    bottom: 60,
    backgroundColor: "#3498DB",
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 25,
  },
  retryButtonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "600",
  },
});
