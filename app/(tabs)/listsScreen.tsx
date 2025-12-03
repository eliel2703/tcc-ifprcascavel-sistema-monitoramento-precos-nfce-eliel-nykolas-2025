"use client";

import {
  Ionicons,
  MaterialCommunityIcons,
  FontAwesome5,
} from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useCallback, useEffect, useState } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { router, useFocusEffect } from "expo-router";
import ScreenContainer from "../../components/ui/ScreenContainer";
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import ShareListModal from "../../components/ui/ShareListModal";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import {
  firebaseService,
  type ShoppingList,
  type ShoppingListItem,
} from "../../services/firebaseService";
import {
  getSharedWithMeLists,
  isListShared,
  isListOwner,
  getLastEditedText,
  updateSharedUsers,
  updateListEditInfo,
  subscribeToSharedList,
  subscribeToSharedWithMeLists,
  leaveSharedList,
} from "../../services/sharedListsService";
import {
  getConnections,
  subscribeToConnections,
} from "../../services/connectionService";
import type { Connection } from "../../types/connections";
import { logger } from "../../utils/logger";
import {
  PREDEFINED_PRODUCTS,
  type SelectedProduct,
  getDisplayName,
} from "../../utils/productsData";
import { ResponsiveUtils } from "../../utils/responsiveUtils";

export default function ListsScreen() {
  const { user } = useAuth();
  const { theme } = useTheme();
  const [lists, setLists] = useState<ShoppingList[]>([]);
  const [personalLists, setPersonalLists] = useState<ShoppingList[]>([]);
  const [sharedLists, setSharedLists] = useState<ShoppingList[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"personal" | "shared">("personal");
  const [refreshKey, setRefreshKey] = useState(0);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [isEditingList, setIsEditingList] = useState(false);
  const [listName, setListName] = useState("");
  const [listDescription, setListDescription] = useState("");
  const [selectedProducts, setSelectedProducts] = useState<SelectedProduct[]>(
    []
  );
  const [saving, setSaving] = useState(false);

  const [editingProductId, setEditingProductId] = useState<string | null>(null);

  const [showViewModal, setShowViewModal] = useState(false);
  const [selectedList, setSelectedList] = useState<ShoppingList | null>(null);

  const [showShareModal, setShowShareModal] = useState(false);
  const [listToShare, setListToShare] = useState<ShoppingList | null>(null);
  const [userConnections, setUserConnections] = useState<Connection[]>([]);
  const [loadingConnections, setLoadingConnections] = useState(false);

  const [showOptionsModal, setShowOptionsModal] = useState(false);
  const [listForOptions, setListForOptions] = useState<ShoppingList | null>(
    null
  );

  const loadUserConnections = useCallback(async () => {
    if (!user) return;

    try {
      setLoadingConnections(true);
      const connections = await getConnections(user.uid);
      setUserConnections(connections);
    } catch (error) {
      logger.error("Error loading connections:", error);
    } finally {
      setLoadingConnections(false);
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      loadUserConnections();
    }
  }, [user, loadUserConnections]);

  useEffect(() => {
    if (!user) return;

    logger.info("🔗 Configurando listener de conexões em tempo real");

    let previousConnectionCount = 0;

    const unsubscribe = subscribeToConnections(user.uid, (connections) => {
      logger.info(`🔗 Conexões atualizadas: ${connections.length} conexões`);

      const acceptedConnections = connections.filter(
        (conn) => conn.status === "accepted"
      );

      if (
        previousConnectionCount > 0 &&
        acceptedConnections.length < previousConnectionCount
      ) {
        logger.info("🚫 Conexão removida detectada! Recarregando listas...");
        setTimeout(() => {
          setRefreshKey((prev) => prev + 1);
        }, 500);
      }

      previousConnectionCount = acceptedConnections.length;
      setUserConnections(acceptedConnections);
    });

    return () => {
      unsubscribe();
    };
  }, [user]);

  useEffect(() => {
    if (!user) return;

    logger.info("📥 Configurando listener de listas compartilhadas comigo");

    const unsubscribe = subscribeToSharedWithMeLists(
      user.uid,
      (sharedLists) => {
        logger.info(
          `📥 Listas compartilhadas atualizadas: ${sharedLists.length} listas`
        );

        const listsFromOthers = sharedLists.filter(
          (list) => !isListOwner(list, user.uid)
        );

        setSharedLists((prevShared) => {
          const myShared = prevShared.filter((list) =>
            isListOwner(list, user.uid)
          );

          const updated = [...myShared, ...listsFromOthers].sort((a, b) => {
            const dateA =
              a.created_at instanceof Date
                ? a.created_at
                : new Date(a.created_at);
            const dateB =
              b.created_at instanceof Date
                ? b.created_at
                : new Date(b.created_at);
            return dateB.getTime() - dateA.getTime();
          });

          return updated;
        });

        setLists((prevLists) => {
          const filtered = prevLists.filter((list) => {
            return (
              isListOwner(list, user.uid) ||
              sharedLists.some((s) => s.id === list.id)
            );
          });

          const newLists = listsFromOthers.filter(
            (newList) => !filtered.some((l) => l.id === newList.id)
          );

          return [...filtered, ...newLists].sort((a, b) => {
            const dateA =
              a.created_at instanceof Date
                ? a.created_at
                : new Date(a.created_at);
            const dateB =
              b.created_at instanceof Date
                ? b.created_at
                : new Date(b.created_at);
            return dateB.getTime() - dateA.getTime();
          });
        });

        setRefreshKey((prev) => prev + 1);
      }
    );

    return () => {
      unsubscribe();
    };
  }, [user]);

  useEffect(() => {
    global.onProductsSelected = (products: SelectedProduct[]) => {
      setSelectedProducts((prevProducts) => {
        const productsMap = new Map(prevProducts.map((p) => [p.id, p]));

        products.forEach((product) => {
          productsMap.set(product.id, product);
        });

        return Array.from(productsMap.values());
      });
    };
    return () => {
      delete global.onProductsSelected;
    };
  }, []);

  const [showLoadErrorDialog, setShowLoadErrorDialog] = useState(false);
  const [showNameRequiredDialog, setShowNameRequiredDialog] = useState(false);
  const [showProductRequiredDialog, setShowProductRequiredDialog] =
    useState(false);
  const [showListCreatedDialog, setShowListCreatedDialog] = useState(false);
  const [showListEditedDialog, setShowListEditedDialog] = useState(false);
  const [showCreateErrorDialog, setShowCreateErrorDialog] = useState(false);
  const [showDeleteSuccessDialog, setShowDeleteSuccessDialog] = useState(false);
  const [showDeleteErrorDialog, setShowDeleteErrorDialog] = useState(false);
  const [showDeleteConfirmDialog, setShowDeleteConfirmDialog] = useState(false);
  const [showUpdateErrorDialog, setShowUpdateErrorDialog] = useState(false);
  const [listToDelete, setListToDelete] = useState<string | null>(null);

  const loadShoppingLists = useCallback(async () => {
    if (!user) return;

    try {
      setLoading(true);

      const activeConnections = await getConnections(user.uid);
      const connectedUserIds = activeConnections.map(
        (conn) => conn.connectionUserId
      );
      console.log(`🔗 [LISTS] Conexões ativas: ${connectedUserIds.length}`);

      const userLists = await firebaseService.getUserShoppingLists(user.uid);

      for (const list of userLists) {
        if (list.sharedWith && list.sharedWith.length > 0) {
          const invalidUsers = list.sharedWith.filter(
            (userId) => !connectedUserIds.includes(userId)
          );

          if (invalidUsers.length > 0) {
            console.log(
              `🧹 [LISTS] Limpando ${invalidUsers.length} usuários inválidos da lista ${list.name}`
            );
            await firebaseService.updateShoppingList(list.id!, {
              sharedWith: list.sharedWith.filter((userId) =>
                connectedUserIds.includes(userId)
              ),
            });
          }
        }
      }

      const cleanedUserLists = await firebaseService.getUserShoppingLists(
        user.uid
      );

      const shared = await getSharedWithMeLists(user.uid);

      const personal = cleanedUserLists.filter((list) =>
        isListOwner(list, user.uid)
      );

      console.log(`📊 [LISTS] Total listas pessoais: ${personal.length}`);

      const myPrivateLists = personal.filter((list) => !isListShared(list));

      console.log(
        `🔒 [LISTS] Listas privadas (não compartilhadas): ${myPrivateLists.length}`
      );

      const sharedWithMe = shared.filter(
        (list) => !isListOwner(list, user.uid)
      );

      console.log(
        `📨 [LISTS] Listas compartilhadas comigo: ${sharedWithMe.length}`
      );

      const mySharedLists = personal.filter((list) => isListShared(list));

      console.log(
        `📤 [LISTS] Minhas listas compartilhadas: ${mySharedLists.length}`
      );

      const allSharedLists = [...sharedWithMe, ...mySharedLists];

      const allLists = [...personal, ...sharedWithMe].sort((a, b) => {
        const dateA =
          a.created_at instanceof Date ? a.created_at : new Date(a.created_at);
        const dateB =
          b.created_at instanceof Date ? b.created_at : new Date(b.created_at);
        return dateB.getTime() - dateA.getTime();
      });

      const sortByDate = (a: ShoppingList, b: ShoppingList) => {
        const dateA =
          a.created_at instanceof Date ? a.created_at : new Date(a.created_at);
        const dateB =
          b.created_at instanceof Date ? b.created_at : new Date(b.created_at);
        return dateB.getTime() - dateA.getTime();
      };

      setLists(allLists);
      setPersonalLists(myPrivateLists.sort(sortByDate));
      setSharedLists(allSharedLists.sort(sortByDate));
    } catch (error) {
      logger.error("Error loading shopping lists:", error);
      setShowLoadErrorDialog(true);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      loadShoppingLists();
    }
  }, [user, loadShoppingLists]);

  useEffect(() => {
    if (!user) return;

    const unsubscribers: (() => void)[] = [];

    const setupListeners = async () => {
      try {
        const userLists = await firebaseService.getUserShoppingLists(user.uid);
        const shared = await getSharedWithMeLists(user.uid);
        const allLists = [...userLists, ...shared];

        allLists.forEach((list) => {
          if (list.id) {
            const unsubscribe = subscribeToSharedList(
              list.id,
              (updatedList) => {
                logger.info(
                  `🔄 Lista atualizada em tempo real: ${updatedList.name}`
                );

                setLists((prevLists) =>
                  prevLists.map((l) =>
                    l.id === updatedList.id ? updatedList : l
                  )
                );

                if (isListOwner(updatedList, user.uid)) {
                  console.log(
                    `🏠 [LISTENER] Lista ${
                      updatedList.name
                    } é minha. isListShared: ${isListShared(updatedList)}`
                  );

                  if (isListShared(updatedList)) {
                    console.log(`📤 [LISTENER] Movendo para Compartilhadas`);
                    setPersonalLists((prevLists) =>
                      prevLists.filter((l) => l.id !== updatedList.id)
                    );

                    setSharedLists((prevShared) => {
                      const exists = prevShared.some(
                        (l) => l.id === updatedList.id
                      );
                      if (exists) {
                        return prevShared.map((l) =>
                          l.id === updatedList.id ? updatedList : l
                        );
                      } else {
                        return [...prevShared, updatedList].sort((a, b) => {
                          const dateA =
                            a.created_at instanceof Date
                              ? a.created_at
                              : new Date(a.created_at);
                          const dateB =
                            b.created_at instanceof Date
                              ? b.created_at
                              : new Date(b.created_at);
                          return dateB.getTime() - dateA.getTime();
                        });
                      }
                    });
                  } else {
                    console.log(
                      `🔒 [LISTENER] Movendo para Minhas Listas (não compartilhada mais)`
                    );
                    setPersonalLists((prevLists) => {
                      const exists = prevLists.some(
                        (l) => l.id === updatedList.id
                      );
                      if (exists) {
                        return prevLists.map((l) =>
                          l.id === updatedList.id ? updatedList : l
                        );
                      } else {
                        return [...prevLists, updatedList].sort((a, b) => {
                          const dateA =
                            a.created_at instanceof Date
                              ? a.created_at
                              : new Date(a.created_at);
                          const dateB =
                            b.created_at instanceof Date
                              ? b.created_at
                              : new Date(b.created_at);
                          return dateB.getTime() - dateA.getTime();
                        });
                      }
                    });

                    setSharedLists((prevShared) =>
                      prevShared.filter((l) => l.id !== updatedList.id)
                    );
                  }
                } else {
                  setSharedLists((prevShared) =>
                    prevShared.map((l) =>
                      l.id === updatedList.id ? updatedList : l
                    )
                  );
                }

                setSelectedList((prevSelected) =>
                  prevSelected?.id === updatedList.id
                    ? updatedList
                    : prevSelected
                );

                setRefreshKey((prev) => prev + 1);
              }
            );

            unsubscribers.push(unsubscribe);
          }
        });
      } catch (error) {
        logger.error("Error setting up list listeners:", error);
      }
    };

    setupListeners();

    return () => {
      unsubscribers.forEach((unsubscribe) => unsubscribe());
    };
  }, [user, lists.length]);

  useFocusEffect(
    useCallback(() => {
      if (user) {
        const checkAndReload = async () => {
          try {
            const needsReload = await AsyncStorage.getItem(
              "lists_needs_reload"
            );
            if (needsReload === "true") {
              logger.info("🔄 Lista modificada externamente, recarregando...");
              await AsyncStorage.removeItem("lists_needs_reload");
              await loadShoppingLists();
            }
          } catch (error) {
            logger.error("Error checking reload flag:", error);
          }
        };

        checkAndReload();
      }
      return () => {};
    }, [user, loadShoppingLists])
  );

  const handleCreateList = async () => {
    resetForm();
    setIsEditingList(false);
    setShowCreateModal(true);
  };

  const resetForm = () => {
    setListName("");
    setListDescription("");
    setSelectedProducts([]);
    setSelectedList(null);
    setIsEditingList(false);
  };

  const handleDeleteProduct = (productId: string) => {
    setSelectedProducts(
      selectedProducts.filter((product) => product.id !== productId)
    );
  };

  const handleEditProduct = (productId: string) => {
    setEditingProductId(editingProductId === productId ? null : productId);
  };

  const updateProductQuantity = (productId: string, delta: number) => {
    const updatedProducts = selectedProducts.map((product) =>
      product.id === productId
        ? { ...product, quantity: Math.max(1, product.quantity + delta) }
        : product
    );
    setSelectedProducts(updatedProducts);

    if (selectedList && selectedList.id) {
      const product = updatedProducts.find((p) => p.id === productId);
      if (product) {
        firebaseService
          .updateShoppingListItem(selectedList.id, productId, {
            quantity: product.quantity,
          })
          .catch((error) => {
            logger.error("Error updating product quantity:", error);
          });
      }
    }
  };

  const updateProductUnit = (productId: string, unit: string) => {
    const updatedProducts = selectedProducts.map((product) =>
      product.id === productId ? { ...product, unit } : product
    );
    setSelectedProducts(updatedProducts);

    if (selectedList && selectedList.id) {
      firebaseService
        .updateShoppingListItem(selectedList.id, productId, {
          unit,
        })
        .catch((error) => {
          logger.error("Error updating product unit:", error);
        });
    }
  };

  const updateProductCustomName = (productId: string, fullName: string) => {
    const product = selectedProducts.find((p) => p.id === productId);
    if (!product) return;

    let baseName = product.name.split(" - ")[0];
    let customName = "";

    if (fullName.includes(" - ")) {
      const parts = fullName.split(" - ");
      baseName = parts[0];
      customName = parts.slice(1).join(" - ");
    } else {
      baseName = fullName;
      customName = "";
    }

    const updatedProducts = selectedProducts.map((p) =>
      p.id === productId
        ? {
            ...p,
            name: baseName,
            customName: customName || undefined,
          }
        : p
    );
    setSelectedProducts(updatedProducts);

    if (selectedList && selectedList.id) {
      firebaseService
        .updateShoppingListItem(selectedList.id, productId, {
          name: fullName,
        })
        .catch((error) => {
          logger.error("Error updating product custom name:", error);
        });
    }
  };

  const saveList = async () => {
    if (!user) return;

    if (!listName.trim()) {
      setShowNameRequiredDialog(true);
      return;
    }

    if (selectedProducts.length === 0) {
      setShowProductRequiredDialog(true);
      return;
    }

    try {
      setSaving(true);

      logger.info(
        "💾 Salvando lista com produtos:",
        selectedProducts.map((p) => ({
          name: p.name,
          customName: p.customName,
          finalName: p.customName ? `${p.name} - ${p.customName}` : p.name,
        }))
      );

      const items: ShoppingListItem[] = selectedProducts.map(
        (product, index) =>
          ({
            id: `${Date.now()}-${index}`,
            name: product.customName
              ? `${product.name} - ${product.customName}`
              : product.name,
            quantity: product.quantity,
            unit: product.unit,
            category: product.category,
            brand: null,
            purchased: false,
            notes: null,
            iconFamily: product.iconFamily,
            icon: product.icon,
            originalProductId: product.id,
            originalProductName: product.name,
          } as any)
      );

      if (selectedList?.id) {
        await firebaseService.updateShoppingList(selectedList.id, {
          name: listName.trim(),
          description: listDescription.trim() || "",
          items: items,
        });

        if (isListShared(selectedList)) {
          const userName = user.displayName || user.email || "Usuário";
          await updateListEditInfo(selectedList.id, user.uid, userName);
        }

        setShowListEditedDialog(true);
      } else {
        await firebaseService.createCustomShoppingList(
          user.uid,
          listName.trim(),
          listDescription.trim() || "",
          items
        );
        setShowListCreatedDialog(true);
      }

      setShowCreateModal(false);
      resetForm();
      loadShoppingLists();
    } catch (error) {
      logger.error("Error saving list:", error);
      setShowCreateErrorDialog(true);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteList = async (listId: string) => {
    try {
      await firebaseService.deleteShoppingList(listId);

      setShowViewModal(false);

      await new Promise((resolve) => setTimeout(resolve, 200));

      setShowDeleteSuccessDialog(true);

      loadShoppingLists();
    } catch (error) {
      logger.error("Error deleting list:", error);
      setShowDeleteErrorDialog(true);
    }
  };

  const handleShareList = (list: ShoppingList) => {
    if (!user) return;

    if (!isListOwner(list, user.uid)) {
      return;
    }

    setListToShare(list);
    setShowShareModal(true);
  };

  const handleShareConfirm = async (userIds: string[]) => {
    if (!user || !listToShare?.id) return;

    try {
      const userName = user.displayName || user.email || "Usuário";

      await updateSharedUsers(listToShare.id, user.uid, userIds, userName);
      setShowShareModal(false);
      setListToShare(null);
      loadShoppingLists();
    } catch (error) {
      logger.error("Error updating shared users:", error);
    }
  };

  const handleLeaveSharedList = async (listId: string) => {
    if (!user) return;

    try {
      const result = await leaveSharedList(listId, user.uid);

      if (result.success) {
        setShowViewModal(false);
        loadShoppingLists();
      } else {
        logger.error("Error leaving shared list:", result.error);
      }
    } catch (error) {
      logger.error("Error leaving shared list:", error);
    }
  };

  const confirmDeleteList = (listId: string, listName: string) => {
    setListToDelete(listId);
    setShowDeleteConfirmDialog(true);
  };

  const handleListPress = (list: ShoppingList) => {
    setSelectedList(list);
    setShowViewModal(true);
  };

  const handleListLongPress = (list: ShoppingList) => {
    setListForOptions(list);
    setShowOptionsModal(true);
  };

  const handleEditList = (list: ShoppingList) => {
    setListName(list.name);
    setListDescription(list.description || "");

    const products = list.items.map((item) => {
      const itemData = item as any;

      let productData: any = null;
      if (!itemData.iconFamily || !itemData.icon) {
        const baseName = item.name.includes(" - ")
          ? item.name.split(" - ")[0]
          : item.name;
        productData = PREDEFINED_PRODUCTS.find((p) => p.name === baseName);
      }

      const iconFamily: "Ionicons" | "MaterialCommunityIcons" | "FontAwesome5" =
        (itemData.iconFamily || productData?.iconFamily || "Ionicons") as
          | "Ionicons"
          | "MaterialCommunityIcons"
          | "FontAwesome5";

      const iconName = (itemData.icon ||
        productData?.icon ||
        "help-circle") as string;

      return {
        id: itemData.originalProductId || `${Date.now()}-${Math.random()}`,
        name:
          itemData.originalProductName ||
          item.name.split(" - ")[0] ||
          item.name,
        iconFamily,
        icon: iconName,
        category: item.category || productData?.category || "Outros",
        quantity: item.quantity,
        unit: item.unit,
        customName: item.name.includes(" - ")
          ? item.name.split(" - ")[1]
          : undefined,
      } as SelectedProduct;
    });

    setSelectedProducts(products);
    setSelectedList(list);
    setIsEditingList(true);
    setShowCreateModal(true);
  };

  const toggleItemPurchased = async (
    listId: string,
    itemId: string,
    purchased: boolean
  ) => {
    try {
      if (selectedList) {
        const updatedItems = selectedList.items.map((item) =>
          item.id === itemId ? { ...item, purchased } : item
        );

        const updatedList = {
          ...selectedList,
          items: updatedItems,
        };

        setSelectedList(updatedList);

        const updateListInArray = (arr: ShoppingList[]) =>
          arr.map((list) =>
            list.id === listId ? { ...list, items: [...updatedItems] } : list
          );

        setLists((prevLists) => [...updateListInArray(prevLists)]);
        setPersonalLists((prevLists) => [...updateListInArray(prevLists)]);
        setSharedLists((prevLists) => [...updateListInArray(prevLists)]);

        setRefreshKey((prev) => prev + 1);
      }

      await firebaseService.updateShoppingListItem(listId, itemId, {
        purchased,
      });

      if (user && selectedList && isListShared(selectedList)) {
        const userName = user.displayName || user.email || "Usuário";
        await updateListEditInfo(listId, user.uid, userName);
      }
    } catch (error) {
      logger.error("Error updating item status:", error);
      setShowUpdateErrorDialog(true);
      loadShoppingLists();
    }
  };

  
  const renderProductIcon = (
    iconFamily: string,
    iconName: string,
    size: number = 20,
    color: string = "#6B7280"
  ) => {
    const IconComponent =
      iconFamily === "MaterialCommunityIcons"
        ? MaterialCommunityIcons
        : iconFamily === "FontAwesome5"
        ? FontAwesome5
        : Ionicons;

    return <IconComponent name={iconName as any} size={size} color={color} />;
  };

  
  const getProductIconsPreview = (
    items: ShoppingListItem[]
  ): {
    iconFamily: string;
    icon: string;
    category: string;
  }[] => {
    const uniqueIcons: {
      iconFamily: string;
      icon: string;
      category: string;
    }[] = [];

    items.forEach((item) => {
      if (
        (item as any).iconFamily &&
        (item as any).icon &&
        uniqueIcons.length < 4
      ) {
        const exists = uniqueIcons.find((i) => i.icon === (item as any).icon);
        if (!exists) {
          uniqueIcons.push({
            iconFamily: (item as any).iconFamily,
            icon: (item as any).icon,
            category: item.category,
          });
        }
      }
    });

    return uniqueIcons;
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
              Carregando listas...
            </Text>
          </View>
        </View>
      </ScreenContainer>
    );
  }

  if (lists.length === 0) {
    return (
      <ScreenContainer
        backgroundColor={theme.background}
        statusBarStyle={theme.statusBar}
        hideStatusBar={true}
      >
        <View style={styles.content}>
          <View style={styles.emptyStateContainer}>
            <Ionicons
              name="document-text-outline"
              size={64}
              color={theme.border}
            />
            <Text style={[styles.emptyTitle, { color: theme.text }]}>
              Nenhuma lista ainda
            </Text>
            <Text
              style={[styles.emptySubtitle, { color: theme.textSecondary }]}
            >
              Crie sua primeira lista de compras ou escaneie uma nota fiscal
            </Text>
          </View>
          <View style={styles.emptyButtonsContainer}>
            <TouchableOpacity
              style={styles.primaryButton}
              onPress={handleCreateList}
            >
              <Ionicons name="add-circle-outline" size={20} color="#FFFFFF" />
              <Text style={styles.primaryButtonText}>Criar Nova Lista</Text>
            </TouchableOpacity>
          </View>
        </View>

        {}
        <Modal
          visible={showCreateModal}
          animationType="slide"
          presentationStyle="pageSheet"
          onRequestClose={() => {
            setShowCreateModal(false);
            resetForm();
          }}
        >
          <View
            style={[
              styles.modalContainer,
              { backgroundColor: theme.background },
            ]}
          >
            <KeyboardAvoidingView
              style={[
                styles.modalContent,
                { backgroundColor: theme.background },
              ]}
              behavior={Platform.OS === "ios" ? "padding" : "height"}
            >
              {}
              <View
                style={[
                  styles.modalHeader,
                  {
                    backgroundColor: theme.backgroundSecondary,
                    borderBottomColor: theme.border,
                  },
                ]}
              >
                <TouchableOpacity
                  onPress={() => {
                    setShowCreateModal(false);
                    resetForm();
                  }}
                  style={[
                    styles.modalCloseButton,
                    { backgroundColor: theme.backgroundTertiary },
                  ]}
                >
                  <Ionicons
                    name="close"
                    size={28}
                    color={theme.textSecondary}
                  />
                </TouchableOpacity>
                <Text
                  style={[styles.modalTitle, { color: theme.text }]}
                  numberOfLines={1}
                >
                  {selectedList?.id
                    ? `Editando: ${selectedList.name}`
                    : "Nova Lista"}
                </Text>
                <TouchableOpacity
                  onPress={saveList}
                  style={[
                    styles.modalSaveButton,
                    {
                      backgroundColor: saving
                        ? theme.textSecondary
                        : theme.primary,
                    },
                  ]}
                  disabled={saving}
                >
                  <Text
                    style={[styles.modalSaveButtonText, { color: "#FFFFFF" }]}
                  >
                    {saving ? "Salvando..." : "Salvar"}
                  </Text>
                </TouchableOpacity>
              </View>

              <ScrollView
                style={styles.modalScrollView}
                showsVerticalScrollIndicator={false}
              >
                {}
                <View
                  style={[
                    styles.modalSection,
                    { backgroundColor: theme.backgroundSecondary },
                  ]}
                >
                  <Text
                    style={[styles.modalSectionTitle, { color: theme.text }]}
                  >
                    Informações da Lista
                  </Text>

                  <View style={styles.inputContainer}>
                    <Text
                      style={[
                        styles.inputLabel,
                        { color: theme.textSecondary },
                      ]}
                    >
                      Nome da Lista *
                    </Text>
                    <TextInput
                      style={[
                        styles.textInput,
                        {
                          backgroundColor: theme.background,
                          color: theme.text,
                          borderColor: theme.border,
                        },
                      ]}
                      placeholderTextColor={theme.textSecondary}
                      value={listName}
                      onChangeText={setListName}
                      placeholder="Ex: Compras do mês"
                    />
                  </View>

                  <View style={styles.inputContainer}>
                    <Text
                      style={[
                        styles.inputLabel,
                        { color: theme.textSecondary },
                      ]}
                    >
                      Descrição (opcional)
                    </Text>
                    <TextInput
                      style={[
                        styles.textInput,
                        styles.textAreaInput,
                        {
                          backgroundColor: theme.background,
                          color: theme.text,
                          borderColor: theme.border,
                        },
                      ]}
                      placeholderTextColor={theme.textSecondary}
                      value={listDescription}
                      onChangeText={setListDescription}
                      placeholder="Ex: Lista para compras de casa"
                      multiline
                      numberOfLines={2}
                    />
                  </View>
                </View>

                {}
                <View
                  style={[
                    styles.modalSection,
                    { backgroundColor: theme.backgroundSecondary },
                  ]}
                >
                  <Text
                    style={[styles.modalSectionTitle, { color: theme.text }]}
                  >
                    Produtos
                  </Text>

                  <TouchableOpacity
                    style={[
                      styles.addProductsButton,
                      {
                        backgroundColor: theme.background,
                        borderColor: theme.border,
                      },
                    ]}
                    onPress={() => {
                      router.push("../product-selection");
                    }}
                  >
                    <View
                      style={[
                        styles.addProductsIconContainer,
                        { backgroundColor: theme.successLight },
                      ]}
                    >
                      <MaterialCommunityIcons
                        name="cart-plus"
                        size={24}
                        color={theme.success}
                      />
                    </View>
                    <View style={styles.addProductsTextContainer}>
                      <Text
                        style={[styles.addProductsTitle, { color: theme.text }]}
                      >
                        Adicionar Produtos
                      </Text>
                      <Text
                        style={[
                          styles.addProductsSubtitle,
                          { color: theme.textSecondary },
                        ]}
                      >
                        Selecione produtos do catálogo
                      </Text>
                    </View>
                    <Ionicons
                      name="chevron-forward"
                      size={24}
                      color={theme.textSecondary}
                    />
                  </TouchableOpacity>
                </View>

                {}
                {selectedProducts.length > 0 && (
                  <View
                    style={[
                      styles.modalSection,
                      { backgroundColor: theme.backgroundSecondary },
                    ]}
                  >
                    <Text
                      style={[styles.modalSectionTitle, { color: theme.text }]}
                    >
                      Produtos Selecionados ({selectedProducts.length})
                    </Text>

                    {selectedProducts.map((product) => {
                      const IconComponent =
                        product.iconFamily === "MaterialCommunityIcons"
                          ? MaterialCommunityIcons
                          : product.iconFamily === "FontAwesome5"
                          ? FontAwesome5
                          : Ionicons;

                      const isEditing = editingProductId === product.id;

                      return (
                        <View key={product.id}>
                          <View
                            style={[
                              styles.productCard,
                              {
                                backgroundColor: theme.background,
                                borderColor: theme.border,
                              },
                            ]}
                          >
                            <View
                              style={[
                                styles.productIconContainer,
                                { backgroundColor: theme.successLight },
                              ]}
                            >
                              <IconComponent
                                name={product.icon as any}
                                size={24}
                                color={theme.success}
                              />
                            </View>
                            <View style={styles.productInfo}>
                              <Text
                                style={[
                                  styles.productName,
                                  { color: theme.text },
                                ]}
                              >
                                {getDisplayName(product)}
                              </Text>
                              <Text
                                style={[
                                  styles.productDetails,
                                  { color: theme.textSecondary },
                                ]}
                              >
                                {product.quantity} {product.unit} •{" "}
                                {product.category}
                              </Text>
                            </View>

                            {}
                            {isEditingList && (
                              <>
                                {}
                                <TouchableOpacity
                                  style={[
                                    styles.editProductButton,
                                    {
                                      backgroundColor: isEditing
                                        ? theme.primaryLight
                                        : theme.backgroundTertiary,
                                    },
                                  ]}
                                  onPress={() => handleEditProduct(product.id)}
                                >
                                  <Ionicons
                                    name={
                                      isEditing ? "checkmark" : "create-outline"
                                    }
                                    size={20}
                                    color={
                                      isEditing
                                        ? theme.primary
                                        : theme.textSecondary
                                    }
                                  />
                                </TouchableOpacity>

                                {}
                                <TouchableOpacity
                                  style={styles.removeProductButton}
                                  onPress={() =>
                                    handleDeleteProduct(product.id)
                                  }
                                >
                                  <Ionicons
                                    name="trash-outline"
                                    size={20}
                                    color="#EF4444"
                                  />
                                </TouchableOpacity>
                              </>
                            )}
                          </View>

                          {}
                          {isEditingList && isEditing && (
                            <View
                              style={[
                                styles.productEditPanel,
                                {
                                  backgroundColor: theme.backgroundTertiary,
                                  borderColor: theme.border,
                                },
                              ]}
                            >
                              {}
                              <View style={styles.editSection}>
                                <Text
                                  style={[
                                    styles.editLabel,
                                    { color: theme.textSecondary },
                                  ]}
                                >
                                  Nome do Produto
                                </Text>
                                <TextInput
                                  style={[
                                    styles.editInput,
                                    {
                                      backgroundColor: theme.background,
                                      color: theme.text,
                                      borderColor: theme.border,
                                    },
                                  ]}
                                  value={
                                    product.customName
                                      ? `${product.name} - ${product.customName}`
                                      : product.name
                                  }
                                  onChangeText={(text) =>
                                    updateProductCustomName(product.id, text)
                                  }
                                  placeholder="Digite o nome do produto"
                                  placeholderTextColor={theme.textSecondary}
                                />
                                <Text
                                  style={[
                                    styles.editHint,
                                    { color: theme.textSecondary },
                                  ]}
                                >
                                  Edite o nome completo do produto
                                </Text>
                              </View>

                              {}
                              <View style={styles.editSection}>
                                <Text
                                  style={[
                                    styles.editLabel,
                                    { color: theme.textSecondary },
                                  ]}
                                >
                                  Quantidade
                                </Text>
                                <View style={styles.quantityEditRow}>
                                  <TouchableOpacity
                                    style={[
                                      styles.quantityEditBtn,
                                      { backgroundColor: theme.background },
                                    ]}
                                    onPress={() =>
                                      updateProductQuantity(product.id, -1)
                                    }
                                  >
                                    <Ionicons
                                      name="remove"
                                      size={20}
                                      color={theme.text}
                                    />
                                  </TouchableOpacity>
                                  <Text
                                    style={[
                                      styles.quantityEditText,
                                      { color: theme.text },
                                    ]}
                                  >
                                    {product.quantity}
                                  </Text>
                                  <TouchableOpacity
                                    style={[
                                      styles.quantityEditBtn,
                                      { backgroundColor: theme.background },
                                    ]}
                                    onPress={() =>
                                      updateProductQuantity(product.id, 1)
                                    }
                                  >
                                    <Ionicons
                                      name="add"
                                      size={20}
                                      color={theme.text}
                                    />
                                  </TouchableOpacity>
                                </View>
                              </View>

                              {}
                              <View style={styles.editSection}>
                                <Text
                                  style={[
                                    styles.editLabel,
                                    { color: theme.textSecondary },
                                  ]}
                                >
                                  Unidade
                                </Text>
                                <View style={styles.unitEditRow}>
                                  {["UN", "KG", "L", "CX", "PCT"].map(
                                    (unit) => (
                                      <TouchableOpacity
                                        key={unit}
                                        style={[
                                          styles.unitEditBtn,
                                          {
                                            backgroundColor:
                                              product.unit === unit
                                                ? theme.primaryLight
                                                : theme.background,
                                            borderColor:
                                              product.unit === unit
                                                ? theme.primary
                                                : theme.border,
                                          },
                                        ]}
                                        onPress={() =>
                                          updateProductUnit(product.id, unit)
                                        }
                                      >
                                        <Text
                                          style={[
                                            styles.unitEditBtnText,
                                            {
                                              color:
                                                product.unit === unit
                                                  ? theme.primary
                                                  : theme.text,
                                            },
                                          ]}
                                        >
                                          {unit}
                                        </Text>
                                      </TouchableOpacity>
                                    )
                                  )}
                                </View>
                              </View>
                            </View>
                          )}
                        </View>
                      );
                    })}
                  </View>
                )}
              </ScrollView>
            </KeyboardAvoidingView>
          </View>
        </Modal>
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
        <View style={styles.header}>
          <Text style={[styles.title, { color: theme.text }]}>Listas</Text>
          <TouchableOpacity
            style={[styles.addButton, { backgroundColor: theme.primaryLight }]}
            onPress={handleCreateList}
          >
            <Ionicons name="add" size={24} color={theme.primary} />
          </TouchableOpacity>
        </View>

        {}
        <View style={styles.tabsContainer}>
          <TouchableOpacity
            style={[
              styles.tab,
              activeTab === "personal" && styles.activeTab,
              activeTab === "personal" && {
                borderBottomColor: theme.primary,
              },
            ]}
            onPress={() => setActiveTab("personal")}
          >
            <Text
              style={[
                styles.tabText,
                { color: theme.textSecondary },
                activeTab === "personal" && styles.activeTabText,
                activeTab === "personal" && { color: theme.primary },
              ]}
            >
              Minhas Listas
            </Text>
            {personalLists.length > 0 && (
              <View
                style={[
                  styles.tabBadge,
                  {
                    backgroundColor:
                      activeTab === "personal"
                        ? theme.primary
                        : theme.backgroundTertiary,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.tabBadgeText,
                    {
                      color:
                        activeTab === "personal"
                          ? "#FFFFFF"
                          : theme.textSecondary,
                    },
                  ]}
                >
                  {personalLists.length}
                </Text>
              </View>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.tab,
              activeTab === "shared" && styles.activeTab,
              activeTab === "shared" && {
                borderBottomColor: theme.primary,
              },
            ]}
            onPress={() => setActiveTab("shared")}
          >
            <Text
              style={[
                styles.tabText,
                { color: theme.textSecondary },
                activeTab === "shared" && styles.activeTabText,
                activeTab === "shared" && { color: theme.primary },
              ]}
            >
              Compartilhadas
            </Text>
            {sharedLists.length > 0 && (
              <View
                style={[
                  styles.tabBadge,
                  {
                    backgroundColor:
                      activeTab === "shared"
                        ? theme.primary
                        : theme.backgroundTertiary,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.tabBadgeText,
                    {
                      color:
                        activeTab === "shared"
                          ? "#FFFFFF"
                          : theme.textSecondary,
                    },
                  ]}
                >
                  {sharedLists.length}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        <ScrollView
          key={refreshKey}
          style={styles.listContainer}
          contentContainerStyle={{ paddingBottom: 120 }}
          showsVerticalScrollIndicator={false}
        >
          {}
          {activeTab === "personal" && (
            <View style={styles.section}>
              {personalLists.length === 0 ? (
                <View style={styles.emptyStateContainer}>
                  <Ionicons
                    name="list-outline"
                    size={64}
                    color={theme.textSecondary}
                  />
                  <Text style={[styles.emptyStateTitle, { color: theme.text }]}>
                    Nenhuma lista criada
                  </Text>
                  <Text
                    style={[
                      styles.emptyStateSubtitle,
                      { color: theme.textSecondary },
                    ]}
                  >
                    Crie sua primeira lista de compras
                  </Text>
                </View>
              ) : (
                personalLists.map((list) => {
                  const progress =
                    (list.items.filter((item) => item.purchased).length /
                      list.items.length) *
                    100;
                  const isComplete = progress === 100;

                  return (
                    <TouchableOpacity
                      key={`${list.id}-${
                        list.items.filter((item) => item.purchased).length
                      }`}
                      style={[
                        styles.listCard,
                        { backgroundColor: theme.backgroundSecondary },
                      ]}
                      onPress={() => handleListPress(list)}
                      onLongPress={() => handleListLongPress(list)}
                      activeOpacity={0.7}
                      delayLongPress={500}
                    >
                      {}
                      <View style={styles.cardHeader}>
                        <View style={styles.cardTitleRow}>
                          <Text
                            style={[styles.cardTitle, { color: theme.text }]}
                            numberOfLines={1}
                          >
                            {list.name}
                          </Text>
                          <View style={styles.cardBadgesRow}>
                            {}
                            {isListShared(list) && (
                              <View
                                style={[
                                  styles.sharedBadge,
                                  { backgroundColor: theme.successLight },
                                ]}
                              >
                                <Ionicons
                                  name="people"
                                  size={13}
                                  color={theme.success}
                                />
                              </View>
                            )}
                            {(list.created_from_invoice ||
                              (list as any).icon) && (
                              <View
                                style={[
                                  styles.invoiceBadge,
                                  { backgroundColor: theme.primaryLight },
                                ]}
                              >
                                <Ionicons
                                  name={(list as any).icon || "receipt"}
                                  size={13}
                                  color={theme.primary}
                                />
                              </View>
                            )}
                            {}
                            {user && isListOwner(list, user.uid) && (
                              <TouchableOpacity
                                style={[
                                  styles.shareButton,
                                  { backgroundColor: theme.successLight },
                                ]}
                                onPress={(e) => {
                                  e.stopPropagation();
                                  handleShareList(list);
                                }}
                              >
                                <Ionicons
                                  name="share-social-outline"
                                  size={16}
                                  color={theme.success}
                                />
                              </TouchableOpacity>
                            )}
                            <TouchableOpacity
                              style={[
                                styles.editButton,
                                { backgroundColor: theme.primaryLight },
                              ]}
                              onPress={(e) => {
                                e.stopPropagation();
                                handleEditList(list);
                              }}
                            >
                              <Ionicons
                                name="create-outline"
                                size={16}
                                color={theme.primary}
                              />
                            </TouchableOpacity>
                            {}
                            {user && isListOwner(list, user.uid) && (
                              <TouchableOpacity
                                style={[
                                  styles.deleteButtonSmall,
                                  { backgroundColor: theme.errorLight },
                                ]}
                                onPress={(e) => {
                                  e.stopPropagation();
                                  confirmDeleteList(list.id!, list.name);
                                }}
                              >
                                <Ionicons
                                  name="trash-outline"
                                  size={16}
                                  color={theme.error}
                                />
                              </TouchableOpacity>
                            )}
                          </View>
                        </View>
                        {list.description && (
                          <Text
                            style={[
                              styles.cardDescription,
                              { color: theme.textSecondary },
                            ]}
                            numberOfLines={2}
                          >
                            {list.description}
                          </Text>
                        )}
                        {}
                        {user && isListShared(list) && list.lastEditedBy && (
                          <Text
                            style={[
                              styles.lastEditedText,
                              { color: theme.textSecondary },
                            ]}
                          >
                            {getLastEditedText(list, user.uid)}
                          </Text>
                        )}
                      </View>

                      {}
                      <View style={styles.statsGrid}>
                        <View
                          style={[
                            styles.statBox,
                            { backgroundColor: theme.backgroundTertiary },
                          ]}
                        >
                          <View
                            style={[
                              styles.statIconContainer,
                              { backgroundColor: theme.primaryLight },
                            ]}
                          >
                            <Ionicons
                              name="list-outline"
                              size={18}
                              color={theme.primary}
                            />
                          </View>
                          <Text
                            style={[styles.statValue, { color: theme.text }]}
                          >
                            {list.items.length}
                          </Text>
                          <Text
                            style={[
                              styles.statLabel,
                              { color: theme.textSecondary },
                            ]}
                          >
                            Itens
                          </Text>
                        </View>

                        <View
                          style={[
                            styles.statBox,
                            { backgroundColor: theme.backgroundTertiary },
                          ]}
                        >
                          <View
                            style={[
                              styles.statIconContainer,
                              { backgroundColor: theme.successLight },
                            ]}
                          >
                            <Ionicons
                              name="checkmark-circle-outline"
                              size={18}
                              color={theme.success}
                            />
                          </View>
                          <Text
                            style={[styles.statValue, { color: theme.text }]}
                          >
                            {list.items.filter((item) => item.purchased).length}
                          </Text>
                          <Text
                            style={[
                              styles.statLabel,
                              { color: theme.textSecondary },
                            ]}
                          >
                            Comprados
                          </Text>
                        </View>
                      </View>

                      {}
                      {getProductIconsPreview(list.items).length > 0 && (
                        <View style={styles.productPreview}>
                          <Text
                            style={[
                              styles.productPreviewLabel,
                              { color: theme.textSecondary },
                            ]}
                          >
                            Produtos:
                          </Text>
                          <View style={styles.productIconsGrid}>
                            {getProductIconsPreview(list.items).map(
                              (item, index) => (
                                <View
                                  key={index}
                                  style={[
                                    styles.productIconCircle,
                                    {
                                      backgroundColor: theme.backgroundTertiary,
                                    },
                                  ]}
                                >
                                  {renderProductIcon(
                                    item.iconFamily,
                                    item.icon,
                                    16,
                                    theme.textSecondary
                                  )}
                                </View>
                              )
                            )}
                            {list.items.length > 4 && (
                              <View
                                style={[
                                  styles.productIconCircle,
                                  { backgroundColor: theme.backgroundTertiary },
                                ]}
                              >
                                <Text
                                  style={[
                                    styles.productIconMoreCount,
                                    { color: theme.textSecondary },
                                  ]}
                                >
                                  +{list.items.length - 4}
                                </Text>
                              </View>
                            )}
                          </View>
                        </View>
                      )}

                      {}
                      <View style={styles.progressSection}>
                        <View style={styles.progressHeader}>
                          <Text
                            style={[
                              styles.progressLabel,
                              { color: theme.textSecondary },
                            ]}
                          >
                            Progresso
                          </Text>
                          <Text
                            style={[
                              styles.progressPercent,
                              { color: theme.text },
                            ]}
                          >
                            {Math.round(progress)}%
                          </Text>
                        </View>
                        <View
                          style={[
                            styles.progressTrack,
                            { backgroundColor: theme.backgroundTertiary },
                          ]}
                        >
                          <View
                            style={[
                              styles.progressBar,
                              {
                                width: `${progress}%`,
                                backgroundColor: isComplete
                                  ? theme.success
                                  : progress > 50
                                  ? theme.primary
                                  : theme.textSecondary,
                              },
                            ]}
                          />
                        </View>
                      </View>

                      {}
                      <View
                        style={[
                          styles.statusIndicator,
                          {
                            backgroundColor: isComplete
                              ? "#10B981"
                              : list.status === "active"
                              ? "#3498DB"
                              : "#6B7280",
                          },
                        ]}
                      />
                    </TouchableOpacity>
                  );
                })
              )}
            </View>
          )}

          {}
          {activeTab === "shared" && (
            <View style={styles.section}>
              {sharedLists.length === 0 ? (
                <View style={styles.emptyStateContainer}>
                  <Ionicons
                    name="people-outline"
                    size={64}
                    color={theme.textSecondary}
                  />
                  <Text style={[styles.emptyStateTitle, { color: theme.text }]}>
                    Nenhuma lista compartilhada
                  </Text>
                  <Text
                    style={[
                      styles.emptyStateSubtitle,
                      { color: theme.textSecondary },
                    ]}
                  >
                    Quando alguém compartilhar uma lista com você, ela aparecerá
                    aqui
                  </Text>
                </View>
              ) : (
                sharedLists.map((list) => {
                  const progress =
                    (list.items.filter((item) => item.purchased).length /
                      list.items.length) *
                    100;
                  const isComplete = progress === 100;

                  return (
                    <TouchableOpacity
                      key={`${list.id}-${
                        list.items.filter((item) => item.purchased).length
                      }`}
                      style={[
                        styles.listCard,
                        { backgroundColor: theme.backgroundSecondary },
                      ]}
                      onPress={() => handleListPress(list)}
                      onLongPress={() => handleListLongPress(list)}
                      activeOpacity={0.7}
                      delayLongPress={500}
                    >
                      {}
                      <View style={styles.cardHeader}>
                        <View style={styles.cardTitleRow}>
                          <Text
                            style={[styles.cardTitle, { color: theme.text }]}
                            numberOfLines={1}
                          >
                            {list.name}
                          </Text>
                          <View style={styles.cardBadgesRow}>
                            {}
                            {isListShared(list) && (
                              <View
                                style={[
                                  styles.sharedBadge,
                                  { backgroundColor: theme.successLight },
                                ]}
                              >
                                <Ionicons
                                  name="people"
                                  size={13}
                                  color={theme.success}
                                />
                              </View>
                            )}
                            {}
                            {user &&
                              isListOwner(list, user.uid) &&
                              isListShared(list) && (
                                <View
                                  style={[
                                    styles.ownerBadge,
                                    {
                                      backgroundColor:
                                        theme.warningLight || "#FEF3C7",
                                      borderColor: theme.warning || "#F59E0B",
                                    },
                                  ]}
                                >
                                  <Ionicons
                                    name="star"
                                    size={11}
                                    color={theme.warning || "#F59E0B"}
                                  />
                                  <Text
                                    style={[
                                      styles.ownerBadgeText,
                                      { color: theme.warning || "#F59E0B" },
                                    ]}
                                  >
                                    Dono(a)
                                  </Text>
                                </View>
                              )}
                            {(list.created_from_invoice ||
                              (list as any).icon) && (
                              <View
                                style={[
                                  styles.invoiceBadge,
                                  { backgroundColor: theme.primaryLight },
                                ]}
                              >
                                <Ionicons
                                  name={(list as any).icon || "receipt"}
                                  size={13}
                                  color={theme.primary}
                                />
                              </View>
                            )}
                            <TouchableOpacity
                              style={[
                                styles.editButton,
                                { backgroundColor: theme.primaryLight },
                              ]}
                              onPress={(e) => {
                                e.stopPropagation();
                                handleEditList(list);
                              }}
                            >
                              <Ionicons
                                name="create-outline"
                                size={16}
                                color={theme.primary}
                              />
                            </TouchableOpacity>
                          </View>
                        </View>
                        {list.description && (
                          <Text
                            style={[
                              styles.cardDescription,
                              { color: theme.textSecondary },
                            ]}
                            numberOfLines={2}
                          >
                            {list.description}
                          </Text>
                        )}
                        {}
                        {user && isListShared(list) && list.lastEditedBy && (
                          <Text
                            style={[
                              styles.lastEditedText,
                              { color: theme.textSecondary },
                            ]}
                          >
                            {getLastEditedText(list, user.uid)}
                          </Text>
                        )}
                      </View>

                      {}
                      <View style={styles.statsGrid}>
                        <View
                          style={[
                            styles.statBox,
                            { backgroundColor: theme.backgroundTertiary },
                          ]}
                        >
                          <View
                            style={[
                              styles.statIconContainer,
                              { backgroundColor: theme.primaryLight },
                            ]}
                          >
                            <Ionicons
                              name="list-outline"
                              size={18}
                              color={theme.primary}
                            />
                          </View>
                          <Text
                            style={[styles.statValue, { color: theme.text }]}
                          >
                            {list.items.length}
                          </Text>
                          <Text
                            style={[
                              styles.statLabel,
                              { color: theme.textSecondary },
                            ]}
                          >
                            Itens
                          </Text>
                        </View>

                        <View
                          style={[
                            styles.statBox,
                            { backgroundColor: theme.backgroundTertiary },
                          ]}
                        >
                          <View
                            style={[
                              styles.statIconContainer,
                              { backgroundColor: theme.successLight },
                            ]}
                          >
                            <Ionicons
                              name="checkmark-circle-outline"
                              size={18}
                              color={theme.success}
                            />
                          </View>
                          <Text
                            style={[styles.statValue, { color: theme.text }]}
                          >
                            {list.items.filter((item) => item.purchased).length}
                          </Text>
                          <Text
                            style={[
                              styles.statLabel,
                              { color: theme.textSecondary },
                            ]}
                          >
                            Comprados
                          </Text>
                        </View>
                      </View>

                      {}
                      {getProductIconsPreview(list.items).length > 0 && (
                        <View style={styles.productPreview}>
                          <Text
                            style={[
                              styles.productPreviewLabel,
                              { color: theme.textSecondary },
                            ]}
                          >
                            Produtos:
                          </Text>
                          <View style={styles.productIconsGrid}>
                            {getProductIconsPreview(list.items).map(
                              (item, index) => (
                                <View
                                  key={index}
                                  style={[
                                    styles.productIconCircle,
                                    {
                                      backgroundColor: theme.backgroundTertiary,
                                    },
                                  ]}
                                >
                                  {renderProductIcon(
                                    item.iconFamily,
                                    item.icon,
                                    16,
                                    theme.textSecondary
                                  )}
                                </View>
                              )
                            )}
                            {list.items.length > 4 && (
                              <View
                                style={[
                                  styles.productIconCircle,
                                  { backgroundColor: theme.backgroundTertiary },
                                ]}
                              >
                                <Text
                                  style={[
                                    styles.productIconMoreCount,
                                    { color: theme.textSecondary },
                                  ]}
                                >
                                  +{list.items.length - 4}
                                </Text>
                              </View>
                            )}
                          </View>
                        </View>
                      )}

                      {}
                      <View style={styles.progressSection}>
                        <View style={styles.progressHeader}>
                          <Text
                            style={[
                              styles.progressLabel,
                              { color: theme.textSecondary },
                            ]}
                          >
                            Progresso
                          </Text>
                          <Text
                            style={[
                              styles.progressPercent,
                              { color: theme.text },
                            ]}
                          >
                            {Math.round(progress)}%
                          </Text>
                        </View>
                        <View
                          style={[
                            styles.progressTrack,
                            { backgroundColor: theme.backgroundTertiary },
                          ]}
                        >
                          <View
                            style={[
                              styles.progressFill,
                              {
                                width: `${progress}%`,
                                backgroundColor: isComplete
                                  ? "#10B981"
                                  : "#3498DB",
                              },
                            ]}
                          />
                        </View>
                      </View>

                      {}
                      <View
                        style={[
                          styles.statusIndicator,
                          {
                            backgroundColor: isComplete
                              ? "#10B981"
                              : list.status === "active"
                              ? "#3498DB"
                              : "#6B7280",
                          },
                        ]}
                      />
                    </TouchableOpacity>
                  );
                })
              )}
            </View>
          )}
        </ScrollView>
      </View>

      {}
      <Modal
        visible={showCreateModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowCreateModal(false)}
      >
        <View
          style={[styles.modalContainer, { backgroundColor: theme.background }]}
        >
          <KeyboardAvoidingView
            style={[styles.modalContent, { backgroundColor: theme.background }]}
            behavior={Platform.OS === "ios" ? "padding" : "height"}
          >
            {}
            <View
              style={[
                styles.modalHeader,
                {
                  backgroundColor: theme.backgroundSecondary,
                  borderBottomColor: theme.border,
                },
              ]}
            >
              <TouchableOpacity
                onPress={() => {
                  setShowCreateModal(false);
                  resetForm();
                }}
                style={[
                  styles.modalCloseButton,
                  { backgroundColor: theme.backgroundTertiary },
                ]}
              >
                <Ionicons name="close" size={24} color={theme.textSecondary} />
              </TouchableOpacity>
              <Text
                style={[styles.modalTitle, { color: theme.text }]}
                numberOfLines={1}
              >
                {selectedList?.id
                  ? `Editando: ${selectedList.name}`
                  : "Nova Lista"}
              </Text>
              <TouchableOpacity
                onPress={saveList}
                style={[
                  styles.modalSaveButton,
                  {
                    backgroundColor: saving
                      ? theme.textSecondary
                      : theme.primary,
                  },
                ]}
                disabled={saving}
              >
                <Text
                  style={[styles.modalSaveButtonText, { color: "#FFFFFF" }]}
                >
                  {saving ? "Salvando..." : "Salvar"}
                </Text>
              </TouchableOpacity>
            </View>

            <ScrollView
              style={styles.modalScrollView}
              showsVerticalScrollIndicator={false}
            >
              {}
              <View
                style={[
                  styles.modalSection,
                  { backgroundColor: theme.backgroundSecondary },
                ]}
              >
                <Text style={[styles.modalSectionTitle, { color: theme.text }]}>
                  Informações da Lista
                </Text>

                <View style={styles.inputContainer}>
                  <Text
                    style={[styles.inputLabel, { color: theme.textSecondary }]}
                  >
                    Nome da Lista *
                  </Text>
                  <TextInput
                    style={[
                      styles.textInput,
                      {
                        backgroundColor: theme.background,
                        color: theme.text,
                        borderColor: theme.border,
                      },
                    ]}
                    value={listName}
                    onChangeText={setListName}
                    placeholder="Ex: Compras do mês"
                    placeholderTextColor={theme.textSecondary}
                  />
                </View>

                <View style={styles.inputContainer}>
                  <Text
                    style={[styles.inputLabel, { color: theme.textSecondary }]}
                  >
                    Descrição (opcional)
                  </Text>
                  <TextInput
                    style={[
                      styles.textInput,
                      styles.textAreaInput,
                      {
                        backgroundColor: theme.background,
                        color: theme.text,
                        borderColor: theme.border,
                      },
                    ]}
                    value={listDescription}
                    onChangeText={setListDescription}
                    placeholder="Ex: Lista para compras de casa"
                    placeholderTextColor={theme.textSecondary}
                    multiline
                    numberOfLines={2}
                  />
                </View>
              </View>

              {}
              <View
                style={[
                  styles.modalSection,
                  { backgroundColor: theme.backgroundSecondary },
                ]}
              >
                <Text style={[styles.modalSectionTitle, { color: theme.text }]}>
                  Produtos
                </Text>

                <TouchableOpacity
                  style={[
                    styles.addProductsButton,
                    {
                      backgroundColor: theme.background,
                      borderColor: theme.border,
                    },
                  ]}
                  onPress={() => router.push("../product-selection")}
                >
                  <View
                    style={[
                      styles.addProductsIconContainer,
                      { backgroundColor: theme.successLight },
                    ]}
                  >
                    <MaterialCommunityIcons
                      name="cart-plus"
                      size={24}
                      color={theme.success}
                    />
                  </View>
                  <View style={styles.addProductsTextContainer}>
                    <Text
                      style={[styles.addProductsTitle, { color: theme.text }]}
                    >
                      Adicionar Produtos
                    </Text>
                    <Text
                      style={[
                        styles.addProductsSubtitle,
                        { color: theme.textSecondary },
                      ]}
                    >
                      Selecione produtos do catálogo
                    </Text>
                  </View>
                  <Ionicons
                    name="chevron-forward"
                    size={24}
                    color={theme.textSecondary}
                  />
                </TouchableOpacity>
              </View>

              {}
              {selectedProducts.length > 0 && (
                <View
                  style={[
                    styles.modalSection,
                    { backgroundColor: theme.backgroundSecondary },
                  ]}
                >
                  <Text
                    style={[styles.modalSectionTitle, { color: theme.text }]}
                  >
                    Produtos Selecionados ({selectedProducts.length})
                  </Text>

                  {selectedProducts.map((product) => {
                    const IconComponent =
                      product.iconFamily === "MaterialCommunityIcons"
                        ? MaterialCommunityIcons
                        : product.iconFamily === "FontAwesome5"
                        ? FontAwesome5
                        : Ionicons;

                    const isEditing = editingProductId === product.id;

                    return (
                      <View key={product.id}>
                        <View
                          style={[
                            styles.productCard,
                            {
                              backgroundColor: theme.backgroundSecondary,
                              borderColor: theme.border,
                            },
                          ]}
                        >
                          <View
                            style={[
                              styles.productIconContainer,
                              { backgroundColor: theme.successLight },
                            ]}
                          >
                            <IconComponent
                              name={product.icon as any}
                              size={24}
                              color={theme.success}
                            />
                          </View>
                          <View style={styles.productInfo}>
                            <Text
                              style={[
                                styles.productName,
                                { color: theme.text },
                              ]}
                            >
                              {product.customName
                                ? `${product.name} - ${product.customName}`
                                : product.name}
                            </Text>
                            <Text
                              style={[
                                styles.productDetails,
                                { color: theme.textSecondary },
                              ]}
                            >
                              {product.quantity} {product.unit} •{" "}
                              {product.category}
                            </Text>
                          </View>

                          {}
                          {isEditingList && (
                            <>
                              {}
                              <TouchableOpacity
                                style={[
                                  styles.editProductButton,
                                  {
                                    backgroundColor: isEditing
                                      ? theme.primaryLight
                                      : theme.backgroundTertiary,
                                  },
                                ]}
                                onPress={() => handleEditProduct(product.id)}
                              >
                                <Ionicons
                                  name={
                                    isEditing ? "checkmark" : "create-outline"
                                  }
                                  size={20}
                                  color={
                                    isEditing
                                      ? theme.primary
                                      : theme.textSecondary
                                  }
                                />
                              </TouchableOpacity>

                              {}
                              <TouchableOpacity
                                style={styles.removeProductButton}
                                onPress={() => handleDeleteProduct(product.id)}
                              >
                                <Ionicons
                                  name="trash-outline"
                                  size={20}
                                  color={theme.error}
                                />
                              </TouchableOpacity>
                            </>
                          )}
                        </View>

                        {}
                        {isEditingList && isEditing && (
                          <View
                            style={[
                              styles.productEditPanel,
                              {
                                backgroundColor: theme.backgroundTertiary,
                                borderColor: theme.border,
                              },
                            ]}
                          >
                            {}
                            <View style={styles.editSection}>
                              <Text
                                style={[
                                  styles.editLabel,
                                  { color: theme.textSecondary },
                                ]}
                              >
                                Nome do Produto:
                              </Text>
                              <TextInput
                                style={[
                                  styles.editInput,
                                  {
                                    backgroundColor: theme.background,
                                    color: theme.text,
                                    borderColor: theme.border,
                                  },
                                ]}
                                value={
                                  product.customName
                                    ? `${product.name} - ${product.customName}`
                                    : product.name
                                }
                                onChangeText={(text) =>
                                  updateProductCustomName(product.id, text)
                                }
                                placeholder="Digite o nome completo do produto"
                                placeholderTextColor={theme.textSecondary}
                              />
                              <Text
                                style={[
                                  styles.editHint,
                                  { color: theme.textSecondary },
                                ]}
                              >
                                Edite o nome completo do produto
                              </Text>
                            </View>

                            {}
                            <View style={styles.editSection}>
                              <Text
                                style={[
                                  styles.editLabel,
                                  { color: theme.textSecondary },
                                ]}
                              >
                                Quantidade:
                              </Text>
                              <View style={styles.quantityEditControls}>
                                <TouchableOpacity
                                  style={[
                                    styles.unitButton,
                                    {
                                      backgroundColor:
                                        theme.backgroundSecondary,
                                      borderColor: theme.border,
                                    },
                                  ]}
                                  onPress={() =>
                                    updateProductQuantity(product.id, -1)
                                  }
                                >
                                  <Ionicons
                                    name="remove"
                                    size={20}
                                    color={theme.text}
                                  />
                                </TouchableOpacity>
                                <Text
                                  style={[
                                    styles.quantityEditValue,
                                    { color: theme.text },
                                  ]}
                                >
                                  {product.quantity}
                                </Text>
                                <TouchableOpacity
                                  style={[
                                    styles.unitButton,
                                    {
                                      backgroundColor:
                                        theme.backgroundSecondary,
                                      borderColor: theme.border,
                                    },
                                  ]}
                                  onPress={() =>
                                    updateProductQuantity(product.id, 1)
                                  }
                                >
                                  <Ionicons
                                    name="add"
                                    size={20}
                                    color={theme.text}
                                  />
                                </TouchableOpacity>
                              </View>
                            </View>

                            {}
                            <View style={styles.editSection}>
                              <Text
                                style={[
                                  styles.editLabel,
                                  { color: theme.textSecondary },
                                ]}
                              >
                                Unidade:
                              </Text>
                              <View style={styles.unitEditRow}>
                                {["UN", "KG", "L", "CX", "PCT"].map((unit) => (
                                  <TouchableOpacity
                                    key={unit}
                                    style={[
                                      styles.unitEditBtn,
                                      {
                                        backgroundColor:
                                          product.unit === unit
                                            ? theme.primary
                                            : theme.background,
                                        borderColor:
                                          product.unit === unit
                                            ? theme.primary
                                            : theme.border,
                                      },
                                    ]}
                                    onPress={() =>
                                      updateProductUnit(product.id, unit)
                                    }
                                  >
                                    <Text
                                      style={[
                                        styles.unitEditBtnText,
                                        {
                                          color:
                                            product.unit === unit
                                              ? "#FFFFFF"
                                              : theme.text,
                                        },
                                      ]}
                                    >
                                      {unit}
                                    </Text>
                                  </TouchableOpacity>
                                ))}
                              </View>
                            </View>
                          </View>
                        )}
                      </View>
                    );
                  })}
                </View>
              )}
            </ScrollView>
          </KeyboardAvoidingView>
        </View>
      </Modal>

      {}
      <Modal
        visible={showViewModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowViewModal(false)}
      >
        <View
          style={[styles.modalContainer, { backgroundColor: theme.background }]}
        >
          <KeyboardAvoidingView
            style={[styles.modalContent, { backgroundColor: theme.background }]}
            behavior={Platform.OS === "ios" ? "padding" : "height"}
          >
            <View
              style={[
                styles.modalHeader,
                {
                  backgroundColor: theme.backgroundSecondary,
                  borderBottomColor: theme.border,
                },
              ]}
            >
              <TouchableOpacity
                onPress={() => {
                  setShowViewModal(false);
                  setSelectedList(null);
                }}
                style={[
                  styles.modalCloseButton,
                  { backgroundColor: theme.backgroundTertiary },
                ]}
              >
                <Ionicons name="close" size={24} color={theme.textSecondary} />
              </TouchableOpacity>
              <Text
                style={[styles.modalTitle, { color: theme.text }]}
                numberOfLines={2}
                ellipsizeMode="tail"
              >
                {selectedList?.name}
              </Text>
              <View style={{ width: 24 }} />
            </View>
            <ScrollView
              style={styles.modalScrollView}
              showsVerticalScrollIndicator={false}
            >
              {selectedList && (
                <>
                  {}
                  <View
                    style={[
                      styles.modalSection,
                      { backgroundColor: theme.backgroundSecondary },
                    ]}
                  >
                    <Text
                      style={[styles.modalSectionTitle, { color: theme.text }]}
                    >
                      Informações
                    </Text>
                    {selectedList.description && (
                      <Text
                        style={[
                          styles.listDescriptionText,
                          { color: theme.textSecondary },
                        ]}
                      >
                        {selectedList.description}
                      </Text>
                    )}
                    <View style={styles.listStatsContainer}>
                      <View style={styles.statItem}>
                        <Ionicons
                          name="list"
                          size={16}
                          color={theme.textSecondary}
                        />
                        <Text
                          style={[
                            styles.statText,
                            { color: theme.textSecondary },
                          ]}
                        >
                          {selectedList.items.length} itens
                        </Text>
                      </View>
                      <View style={styles.statItem}>
                        <Ionicons
                          name="checkmark-circle"
                          size={16}
                          color={theme.textSecondary}
                        />
                        <Text
                          style={[
                            styles.statText,
                            { color: theme.textSecondary },
                          ]}
                        >
                          {
                            selectedList.items.filter((item) => item.purchased)
                              .length
                          }{" "}
                          comprados
                        </Text>
                      </View>
                    </View>

                    {}
                    <View
                      style={styles.progressContainer}
                      key={`progress-${
                        selectedList.items.filter((item) => item.purchased)
                          .length
                      }`}
                    >
                      <View
                        style={[
                          styles.progressBarOld,
                          { backgroundColor: theme.backgroundTertiary },
                        ]}
                      >
                        <View
                          style={[
                            styles.progressFill,
                            {
                              backgroundColor: theme.success,
                              width: `${
                                (selectedList.items.filter(
                                  (item) => item.purchased
                                ).length /
                                  selectedList.items.length) *
                                100
                              }%`,
                            },
                          ]}
                        />
                      </View>
                      <Text
                        style={[
                          styles.progressText,
                          { color: theme.textSecondary },
                        ]}
                      >
                        {Math.round(
                          (selectedList.items.filter((item) => item.purchased)
                            .length /
                            selectedList.items.length) *
                            100
                        )}
                        %
                      </Text>
                    </View>
                  </View>

                  {}
                  <View
                    style={[
                      styles.modalSection,
                      { backgroundColor: theme.backgroundSecondary },
                    ]}
                  >
                    <Text
                      style={[styles.modalSectionTitle, { color: theme.text }]}
                    >
                      Produtos
                    </Text>
                    {selectedList.items.map((item) => {
                      const itemData = item as any;
                      const iconFamily = itemData.iconFamily || "Ionicons";
                      const icon = itemData.icon || "help-circle";

                      return (
                        <View key={item.id}>
                          <TouchableOpacity
                            style={[
                              styles.itemCheckCard,
                              {
                                backgroundColor: item.purchased
                                  ? theme.backgroundTertiary
                                  : theme.backgroundSecondary,
                                borderColor: theme.border,
                              },
                              item.purchased && styles.itemCheckCardCompleted,
                            ]}
                            onPress={() =>
                              toggleItemPurchased(
                                selectedList.id!,
                                item.id,
                                !item.purchased
                              )
                            }
                            activeOpacity={0.7}
                          >
                            {}
                            <View style={styles.checkboxContainer}>
                              <View
                                style={[
                                  styles.checkbox,
                                  {
                                    backgroundColor: item.purchased
                                      ? theme.success
                                      : theme.background,
                                    borderColor: item.purchased
                                      ? theme.success
                                      : theme.border,
                                  },
                                ]}
                              >
                                {item.purchased && (
                                  <Ionicons
                                    name="checkmark"
                                    size={16}
                                    color="#FFFFFF"
                                  />
                                )}
                              </View>
                            </View>

                            {}
                            <View
                              style={[
                                styles.productIconCircleModal,
                                {
                                  backgroundColor: item.purchased
                                    ? theme.background
                                    : theme.primaryLight,
                                },
                                item.purchased &&
                                  styles.productIconCircleModalCompleted,
                              ]}
                            >
                              {renderProductIcon(
                                iconFamily,
                                icon,
                                20,
                                item.purchased
                                  ? theme.textSecondary
                                  : theme.primary
                              )}
                            </View>

                            {}
                            <View style={styles.itemInfo}>
                              <Text
                                style={[
                                  styles.itemName,
                                  {
                                    color: item.purchased
                                      ? theme.textSecondary
                                      : theme.text,
                                  },
                                  item.purchased && styles.itemNameCompleted,
                                ]}
                              >
                                {item.name}
                              </Text>
                              <Text
                                style={[
                                  styles.itemDetails,
                                  { color: theme.textSecondary },
                                  item.purchased && styles.itemDetailsCompleted,
                                ]}
                              >
                                {item.quantity} {item.unit} • {item.category}
                              </Text>
                            </View>
                          </TouchableOpacity>
                        </View>
                      );
                    })}
                  </View>
                </>
              )}
            </ScrollView>
          </KeyboardAvoidingView>
        </View>
      </Modal>

      <ConfirmDialog
        visible={showLoadErrorDialog}
        title="Erro"
        message="Não foi possível carregar as listas"
        onConfirm={() => setShowLoadErrorDialog(false)}
        confirmText="OK"
      />

      <ConfirmDialog
        visible={showNameRequiredDialog}
        title="Erro"
        message="Nome da lista é obrigatório"
        onConfirm={() => setShowNameRequiredDialog(false)}
        confirmText="OK"
      />

      <ConfirmDialog
        visible={showProductRequiredDialog}
        title="Erro"
        message="Adicione pelo menos um produto à lista"
        onConfirm={() => setShowProductRequiredDialog(false)}
        confirmText="OK"
      />

      <ConfirmDialog
        visible={showListCreatedDialog}
        title="Sucesso"
        message="Lista criada com sucesso!"
        onConfirm={() => setShowListCreatedDialog(false)}
        confirmText="OK"
      />

      <ConfirmDialog
        visible={showListEditedDialog}
        title="Sucesso"
        message="Lista alterada com sucesso!"
        onConfirm={() => setShowListEditedDialog(false)}
        confirmText="OK"
      />

      <ConfirmDialog
        visible={showCreateErrorDialog}
        title="Erro"
        message="Não foi possível criar a lista"
        onConfirm={() => setShowCreateErrorDialog(false)}
        confirmText="OK"
      />

      <ConfirmDialog
        visible={showDeleteSuccessDialog}
        title="Sucesso"
        message="Lista excluída com sucesso!"
        onConfirm={() => setShowDeleteSuccessDialog(false)}
        confirmText="OK"
      />

      <ConfirmDialog
        visible={showDeleteErrorDialog}
        title="Erro"
        message="Não foi possível excluir a lista"
        onConfirm={() => setShowDeleteErrorDialog(false)}
        confirmText="OK"
      />

      <ConfirmDialog
        visible={showDeleteConfirmDialog}
        title="Confirmar Exclusão"
        message="Tem certeza que deseja excluir esta lista?"
        onConfirm={() => {
          if (listToDelete) {
            handleDeleteList(listToDelete);
            setListToDelete(null);
          }
          setShowDeleteConfirmDialog(false);
        }}
        onCancel={() => {
          setListToDelete(null);
          setShowDeleteConfirmDialog(false);
        }}
        confirmText="Excluir"
        cancelText="Cancelar"
        danger
      />

      <ConfirmDialog
        visible={showUpdateErrorDialog}
        title="Erro"
        message="Não foi possível atualizar o item"
        onConfirm={() => setShowUpdateErrorDialog(false)}
        confirmText="OK"
      />

      {}
      <Modal
        visible={showOptionsModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowOptionsModal(false)}
      >
        <TouchableOpacity
          style={styles.optionsModalOverlay}
          activeOpacity={1}
          onPress={() => setShowOptionsModal(false)}
        >
          <View
            style={[
              styles.optionsModalContent,
              { backgroundColor: theme.backgroundSecondary },
            ]}
            onStartShouldSetResponder={() => true}
          >
            <View style={styles.optionsModalHeader}>
              <Ionicons name="list" size={24} color={theme.primary} />
              <Text
                style={[styles.optionsModalTitle, { color: theme.text }]}
                numberOfLines={1}
              >
                {listForOptions?.name}
              </Text>
            </View>

            <View style={styles.optionsModalDivider} />

            {}
            <TouchableOpacity
              style={styles.optionsModalButton}
              onPress={() => {
                setShowOptionsModal(false);
                if (listForOptions) handleListPress(listForOptions);
              }}
            >
              <Ionicons name="eye-outline" size={22} color={theme.primary} />
              <Text
                style={[styles.optionsModalButtonText, { color: theme.text }]}
              >
                Visualizar
              </Text>
            </TouchableOpacity>

            {}
            <TouchableOpacity
              style={styles.optionsModalButton}
              onPress={() => {
                setShowOptionsModal(false);
                if (listForOptions) handleEditList(listForOptions);
              }}
            >
              <Ionicons name="create-outline" size={22} color={theme.primary} />
              <Text
                style={[styles.optionsModalButtonText, { color: theme.text }]}
              >
                Editar
              </Text>
            </TouchableOpacity>

            {}
            {user &&
              listForOptions &&
              isListOwner(listForOptions, user.uid) && (
                <TouchableOpacity
                  style={styles.optionsModalButton}
                  onPress={() => {
                    setShowOptionsModal(false);
                    if (listForOptions) handleShareList(listForOptions);
                  }}
                >
                  <Ionicons
                    name="share-social-outline"
                    size={22}
                    color={theme.success}
                  />
                  <Text
                    style={[
                      styles.optionsModalButtonText,
                      { color: theme.text },
                    ]}
                  >
                    Compartilhar
                  </Text>
                </TouchableOpacity>
              )}

            {}
            {user &&
              listForOptions &&
              !isListOwner(listForOptions, user.uid) &&
              isListShared(listForOptions) && (
                <TouchableOpacity
                  style={styles.optionsModalButton}
                  onPress={() => {
                    setShowOptionsModal(false);
                    if (listForOptions?.id) {
                      handleLeaveSharedList(listForOptions.id);
                    }
                  }}
                >
                  <Ionicons
                    name="exit-outline"
                    size={22}
                    color={theme.warning}
                  />
                  <Text
                    style={[
                      styles.optionsModalButtonText,
                      { color: theme.warning },
                    ]}
                  >
                    Sair da Lista
                  </Text>
                </TouchableOpacity>
              )}

            {}
            {user &&
              listForOptions &&
              isListOwner(listForOptions, user.uid) && (
                <TouchableOpacity
                  style={styles.optionsModalButton}
                  onPress={() => {
                    setShowOptionsModal(false);
                    if (listForOptions) {
                      confirmDeleteList(
                        listForOptions.id!,
                        listForOptions.name
                      );
                    }
                  }}
                >
                  <Ionicons
                    name="trash-outline"
                    size={22}
                    color={theme.error}
                  />
                  <Text
                    style={[
                      styles.optionsModalButtonText,
                      { color: theme.error },
                    ]}
                  >
                    Excluir
                  </Text>
                </TouchableOpacity>
              )}

            <View style={styles.optionsModalDivider} />

            {}
            <TouchableOpacity
              style={styles.optionsModalButton}
              onPress={() => setShowOptionsModal(false)}
            >
              <Ionicons
                name="close-circle-outline"
                size={22}
                color={theme.textSecondary}
              />
              <Text
                style={[
                  styles.optionsModalButtonText,
                  { color: theme.textSecondary },
                ]}
              >
                Cancelar
              </Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      {}
      <ShareListModal
        visible={showShareModal}
        list={listToShare}
        connections={userConnections}
        onClose={() => {
          setShowShareModal(false);
          setListToShare(null);
        }}
        onShare={handleShareConfirm}
        loading={loadingConnections}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
    paddingTop: ResponsiveUtils.getVerticalSpacing(),
    paddingHorizontal: ResponsiveUtils.getHorizontalPadding(),
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 12,
    marginLeft: 4,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: ResponsiveUtils.getVerticalSpacing(),
  },
  tabsContainer: {
    flexDirection: "row",
    marginBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(0,0,0,0.05)",
  },
  tab: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    borderBottomWidth: 2,
    borderBottomColor: "transparent",
    gap: 8,
  },
  activeTab: {
    borderBottomWidth: 2,
  },
  tabText: {
    fontSize: 15,
    fontWeight: "500",
  },
  activeTabText: {
    fontWeight: "700",
  },
  tabBadge: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 6,
  },
  tabBadgeText: {
    fontSize: 12,
    fontWeight: "700",
  },
  emptyStateContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 60,
    paddingHorizontal: 40,
  },
  emptyStateTitle: {
    fontSize: 20,
    fontWeight: "700",
    marginTop: 16,
    textAlign: "center",
  },
  emptyStateSubtitle: {
    fontSize: 14,
    marginTop: 8,
    textAlign: "center",
    lineHeight: 20,
  },
  title: {
    fontSize: ResponsiveUtils.getFontSizes().header,
    fontWeight: "bold",
    color: "#1F2937",
    flexShrink: 1,
  },
  addButton: {
    width: ResponsiveUtils.isSmallDevice ? 36 : 40,
    height: ResponsiveUtils.isSmallDevice ? 36 : 40,
    borderRadius: ResponsiveUtils.isSmallDevice ? 18 : 20,
    backgroundColor: "#F3F4F6",
    justifyContent: "center",
    alignItems: "center",
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    fontSize: ResponsiveUtils.getFontSizes().large,
    color: "#6B7280",
  },
  buttonContainer: {
    marginTop: ResponsiveUtils.getVerticalSpacing() * 1.5,
    top: -30,
    alignItems: "center",
  },
  listContainer: {
    flex: 1,
    paddingHorizontal: 2,
  },
  listCard: {
    backgroundColor: "#FFFFFF",
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 16,
    padding: 16,
    marginBottom: 12,
    marginHorizontal: 2,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
    borderTopRightRadius: 5,
    borderTopLeftRadius: 5,
  },

  cardHeader: {
    marginBottom: 12,
  },
  cardTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#1F2937",
    flex: 1,
  },
  cardBadgesRow: {
    flexDirection: "row",
    gap: 6,
    alignItems: "center",
  },
  invoiceBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#EEF2FF",
    justifyContent: "center",
    alignItems: "center",
  },
  sharedBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#D1FAE5",
    justifyContent: "center",
    alignItems: "center",
  },
  ownerBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    gap: 4,
  },
  ownerBadgeText: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  shareButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#D1FAE5",
    justifyContent: "center",
    alignItems: "center",
  },
  editButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#EFF6FF",
    justifyContent: "center",
    alignItems: "center",
  },
  deleteButtonSmall: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "transparent",
    justifyContent: "center",
    alignItems: "center",
  },
  cardDescription: {
    fontSize: 13,
    color: "#6B7280",
    lineHeight: 18,
  },
  lastEditedText: {
    fontSize: 11,
    color: "#9CA3AF",
    marginTop: 4,
    fontStyle: "italic",
  },

  statsGrid: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 12,
  },
  statBox: {
    flex: 1,
    borderRadius: 10,
    padding: 10,
    alignItems: "center",
    gap: 4,
  },
  statIconContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 2,
  },
  statValue: {
    fontSize: 16,
    fontWeight: "700",
    color: "#1F2937",
  },
  statLabel: {
    fontSize: 10,
    fontWeight: "500",
    color: "#6B7280",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },

  productPreview: {
    marginBottom: 16,
  },
  productPreviewLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: "#6B7280",
    marginBottom: 8,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  productIconsGrid: {
    flexDirection: "row",
    gap: 8,
  },
  productIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#F3F4F6",
    justifyContent: "center",
    alignItems: "center",
  },
  productIconMoreCount: {
    fontSize: 12,
    fontWeight: "600",
    color: "#6B7280",
  },

  progressSection: {
    marginBottom: 0,
  },
  progressHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  progressLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: "#6B7280",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  progressPercent: {
    fontSize: 14,
    fontWeight: "700",
    color: "#1F2937",
  },
  progressTrack: {
    height: 8,
    backgroundColor: "#E5E7EB",
    borderRadius: 4,
    overflow: "hidden",
  },
  progressBar: {
    height: "100%",
    borderTopLeftRadius: 4,
    borderBottomLeftRadius: 4,
  },

  statusIndicator: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 0,
    height: 6,
    borderTopRightRadius: 16,
    borderTopLeftRadius: 16,
    boxShadow: "0px 2px 4px rgba(0, 0, 0, 0.1)",
  },

  listStats: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  statItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  statText: {
    fontSize: 12,
    color: "#6B7280",
  },
  productIconsPreview: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
    gap: 8,
  },
  productIconsLabel: {
    fontSize: 12,
    color: "#6B7280",
    fontWeight: "500",
  },
  productIconsRow: {
    flexDirection: "row",
    gap: 6,
  },
  productIconBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#EBF8FF",
    justifyContent: "center",
    alignItems: "center",
  },
  productIconMore: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#F3F4F6",
    justifyContent: "center",
    alignItems: "center",
  },
  productIconMoreText: {
    fontSize: 11,
    color: "#6B7280",
    fontWeight: "600",
  },
  invoiceTag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginBottom: 12,
  },
  invoiceTagText: {
    fontSize: 12,
    color: "#3498DB",
    fontWeight: "500",
  },
  progressContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  progressBarOld: {
    flex: 1,
    height: 6,
    backgroundColor: "#E5E7EB",
    borderRadius: 3,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    backgroundColor: "#3498DB",
    borderRadius: 3,
  },
  progressText: {
    fontSize: 12,
    color: "#6B7280",
    fontWeight: "500",
    minWidth: 30,
  },

  statsSection: {
    marginBottom: 20,
  },

  modalContainer: {
    flex: 1,
  },
  modalContent: {
    flex: 1,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
    borderBottomWidth: 1,
    minHeight: 80,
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
    fontWeight: "bold",
    color: "#1F2937",
    flex: 1,
    textAlign: "center",
    marginHorizontal: 16,
  },
  modalSaveButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  modalSaveButtonDisabled: {},
  modalSaveButtonText: {
    fontWeight: "600",
    fontSize: 14,
  },
  modalScrollView: {
    flex: 1,
    padding: 20,
  },
  modalSection: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  modalSectionTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#1F2937",
    marginBottom: 16,
  },
  inputContainer: {
    marginBottom: 16,
  },
  inputContainerSmall: {
    flex: 1,
    marginRight: 8,
  },
  inputContainerMedium: {
    flex: 2,
    marginLeft: 8,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: "500",
    color: "#374151",
    marginBottom: 8,
  },
  textInput: {
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    color: "#1F2937",
    backgroundColor: "#FFFFFF",
  },
  textAreaInput: {
    height: 60,
    textAlignVertical: "top",
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "flex-end",
  },
  unitSelector: {
    maxHeight: 40,
  },
  unitButton: {
    backgroundColor: "#F3F4F6",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
    marginRight: 8,
  },
  unitButtonSelected: {
    backgroundColor: "#3498DB",
  },
  unitButtonText: {
    fontSize: 14,
    color: "#6B7280",
    fontWeight: "500",
  },
  unitButtonTextSelected: {
    color: "#FFFFFF",
  },
  categorySelector: {
    maxHeight: 40,
  },
  categoryButton: {
    backgroundColor: "#F3F4F6",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    marginRight: 6,
  },
  categoryButtonSelected: {
    backgroundColor: "#3498DB",
  },
  categoryButtonText: {
    fontSize: 12,
    color: "#6B7280",
    fontWeight: "500",
  },
  categoryButtonTextSelected: {
    color: "#FFFFFF",
  },
  addItemButton: {
    backgroundColor: "#3498DB",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    borderRadius: 8,
    marginTop: 8,
    gap: 8,
  },
  addItemButtonText: {
    color: "#FFFFFF",
    fontWeight: "600",
    fontSize: 16,
  },
  itemCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F8F9FA",
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
  },
  itemInfo: {
    flex: 1,
  },
  itemName: {
    fontSize: 14,
    fontWeight: "600",
    color: "#1F2937",
    marginBottom: 2,
  },
  itemDetails: {
    fontSize: 12,
    color: "#6B7280",
  },
  removeItemButton: {
    padding: 8,
  },

  addProductsButton: {
    backgroundColor: "#FFFFFF",
    borderWidth: 2,
    borderColor: "#10B981",
    borderRadius: 12,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  addProductsIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#ECFDF5",
    justifyContent: "center",
    alignItems: "center",
  },
  addProductsTextContainer: {
    flex: 1,
  },
  addProductsTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#1F2937",
    marginBottom: 2,
  },
  addProductsSubtitle: {
    fontSize: 14,
    color: "#6B7280",
  },

  productCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F8F9FA",
    padding: 14,
    borderRadius: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  productIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#ECFDF5",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  productInfo: {
    flex: 1,
  },
  productName: {
    fontSize: 15,
    fontWeight: "600",
    color: "#1F2937",
    marginBottom: 3,
  },
  productDetails: {
    fontSize: 13,
    color: "#6B7280",
  },
  removeProductButton: {
    padding: 8,
    marginLeft: 8,
  },
  editProductButton: {
    padding: 8,
    marginLeft: 4,
    borderRadius: 8,
    minWidth: 36,
    minHeight: 36,
    justifyContent: "center",
    alignItems: "center",
  },
  productEditPanel: {
    marginTop: -8,
    marginBottom: 8,
    marginHorizontal: 0,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
  },
  editSection: {
    marginBottom: 16,
  },
  editLabel: {
    fontSize: 13,
    fontWeight: "600",
    marginBottom: 8,
  },
  editHint: {
    fontSize: 11,
    fontStyle: "italic",
    marginTop: 4,
  },
  editInput: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    fontSize: 15,
  },
  quantityEditRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  quantityEditBtn: {
    width: 40,
    height: 40,
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
  },
  quantityEditText: {
    fontSize: 18,
    fontWeight: "700",
    minWidth: 40,
    textAlign: "center",
  },
  unitEditRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 6,
  },
  unitEditBtn: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 8,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
    minWidth: 0,
  },
  unitEditBtnText: {
    fontSize: 13,
    fontWeight: "700",
  },

  viewModalActions: {
    flexDirection: "row",
    gap: 8,
    flexShrink: 0,
    minWidth: 80,
  },
  modalEditButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#EBF8FF",
    justifyContent: "center",
    alignItems: "center",
  },
  deleteButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "transparent",
    justifyContent: "center",
    alignItems: "center",
  },
  listDescriptionText: {
    fontSize: 14,
    color: "#6B7280",
    marginBottom: 16,
    lineHeight: 20,
  },
  listStatsContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 16,
  },

  itemCheckCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
    borderWidth: 1,
    gap: 12,
  },
  itemCheckContent: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    gap: 12,
  },
  editItemButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: "center",
    alignItems: "center",
  },
  itemCheckCardCompleted: {},
  productIconCircleModal: {
    width: 40,
    height: 40,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
  },
  productIconCircleModalCompleted: {},
  checkboxContainer: {
    marginRight: 0,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    justifyContent: "center",
    alignItems: "center",
  },
  checkboxChecked: {},
  itemNameCompleted: {
    textDecorationLine: "line-through",
    color: "#9CA3AF",
  },
  itemDetailsCompleted: {
    textDecorationLine: "line-through",
    color: "#9CA3AF",
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#6B7280",
    marginTop: 16,
    textAlign: "center",
  },
  emptySubtitle: {
    fontSize: 14,
    color: "#9CA3AF",
    marginTop: 8,
    textAlign: "center",
    paddingHorizontal: 40,
  },
  emptyButtonsContainer: {
    position: "absolute",
    bottom: 180,
    left: 20,
    right: 20,
    gap: 12,
  },
  primaryButton: {
    backgroundColor: "#3498DB",
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 8,
  },
  primaryButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  secondaryButton: {
    backgroundColor: "transparent",
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 8,
    borderWidth: 2,
  },
  secondaryButtonText: {
    fontSize: 16,
    fontWeight: "600",
  },
  optionsModalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "flex-end",
  },
  optionsModalContent: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 20,
    paddingBottom: Platform.OS === "ios" ? 40 : 20,
    paddingHorizontal: 20,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: -4,
    },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 10,
  },
  optionsModalHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 16,
  },
  optionsModalTitle: {
    fontSize: 20,
    fontWeight: "700",
    flex: 1,
  },
  optionsModalDivider: {
    height: 1,
    backgroundColor: "rgba(0, 0, 0, 0.08)",
    marginVertical: 8,
  },
  optionsModalButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    paddingVertical: 16,
    paddingHorizontal: 8,
  },
  optionsModalButtonText: {
    fontSize: 16,
    fontWeight: "500",
    flex: 1,
  },
  editItemModalContent: {
    marginTop: "auto",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: "80%",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: -4,
    },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 10,
  },
  editItemScrollView: {
    padding: 20,
  },
  editItemField: {
    marginBottom: 24,
  },
  editItemLabel: {
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 8,
  },
  editItemInput: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    fontSize: 16,
  },
  quantityEditControls: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
  },
  quantityEditButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: "center",
    alignItems: "center",
  },
  quantityEditValue: {
    fontSize: 24,
    fontWeight: "700",
    minWidth: 60,
    textAlign: "center",
  },
  unitEditButtons: {
    flexDirection: "row",
    gap: 8,
    flexWrap: "wrap",
  },
  unitEditButton: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 12,
    borderWidth: 2,
  },
  unitEditButtonText: {
    fontSize: 15,
    fontWeight: "600",
  },
  editItemActions: {
    flexDirection: "row",
    gap: 12,
    padding: 20,
    borderTopWidth: 1,
  },
  editItemCancelButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
  },
  editItemCancelText: {
    fontSize: 16,
    fontWeight: "600",
  },
  editItemSaveButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
  },
  editItemSaveText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#FFFFFF",
  },
});
