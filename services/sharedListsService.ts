

import {
  collection,
  doc,
  getDoc,
  getDocs,
  updateDoc,
  query,
  where,
  serverTimestamp,
  arrayUnion,
  arrayRemove,
  onSnapshot,
} from "firebase/firestore";
import { db } from "../config/firebaseConfig";
import { logger } from "../utils/logger";
import type { ShoppingList } from "./firebaseService";
import { getConnections } from "./connectionService";

interface OperationResult {
  success: boolean;
  error?: string;
  data?: any;
}

export async function shareListWithUsers(
  listId: string,
  ownerUserId: string,
  userIds: string[],
  ownerName: string
): Promise<OperationResult> {
  try {

    const connections = await getConnections(ownerUserId);
    const connectedUserIds = connections.map((c) => c.connectionUserId);

    const invalidUsers = userIds.filter((id) => !connectedUserIds.includes(id));
    if (invalidUsers.length > 0) {
      return {
        success: false,
        error: "Você só pode compartilhar com usuários conectados",
      };
    }

    const listRef = doc(db, "shopping_lists", listId);
    const listSnap = await getDoc(listRef);

    if (!listSnap.exists()) {
      return { success: false, error: "Lista não encontrada" };
    }

    const listData = listSnap.data();

    if (listData.userId !== ownerUserId) {
      return { success: false, error: "Apenas o criador pode compartilhar a lista" };
    }

    await updateDoc(listRef, {
      sharedWith: arrayUnion(...userIds),
      ownerId: ownerUserId,
      lastEditedBy: ownerUserId,
      lastEditedByName: ownerName,
      lastEditedAt: serverTimestamp(),
    });

    logger.info("Lista compartilhada com sucesso", { listId, userIds });

    return { success: true };
  } catch (error: any) {
    logger.error("Erro ao compartilhar lista:", error);
    return { success: false, error: error.message };
  }
}

export async function unshareListWithUsers(
  listId: string,
  ownerUserId: string,
  userIds: string[]
): Promise<OperationResult> {
  try {
    const listRef = doc(db, "shopping_lists", listId);
    const listSnap = await getDoc(listRef);

    if (!listSnap.exists()) {
      return { success: false, error: "Lista não encontrada" };
    }

    const listData = listSnap.data();

    if (listData.userId !== ownerUserId && listData.ownerId !== ownerUserId) {
      return { success: false, error: "Apenas o criador pode remover compartilhamento" };
    }

    await updateDoc(listRef, {
      sharedWith: arrayRemove(...userIds),
      lastEditedAt: serverTimestamp(),
    });

    logger.info("Compartilhamento removido", { listId, userIds });

    return { success: true };
  } catch (error: any) {
    logger.error("Erro ao remover compartilhamento:", error);
    return { success: false, error: error.message };
  }
}

export async function updateSharedUsers(
  listId: string,
  ownerUserId: string,
  newUserIds: string[],
  ownerName: string
): Promise<OperationResult> {
  try {
    const listRef = doc(db, "shopping_lists", listId);
    const listSnap = await getDoc(listRef);

    if (!listSnap.exists()) {
      return { success: false, error: "Lista não encontrada" };
    }

    const listData = listSnap.data();

    if (listData.userId !== ownerUserId && listData.ownerId !== ownerUserId) {
      return { success: false, error: "Apenas o criador pode modificar compartilhamento" };
    }

    const currentSharedWith = listData.sharedWith || [];

    const toAdd = newUserIds.filter(id => !currentSharedWith.includes(id));

    const toRemove = currentSharedWith.filter((id: string) => !newUserIds.includes(id));

    await updateDoc(listRef, {
      sharedWith: newUserIds,
      ownerId: ownerUserId,
      lastEditedBy: ownerUserId,
      lastEditedByName: ownerName,
      lastEditedAt: serverTimestamp(),
    });

    logger.info("Lista de compartilhamento atualizada", {
      listId,
      adicionados: toAdd.length,
      removidos: toRemove.length
    });

    return { success: true };
  } catch (error: any) {
    logger.error("Erro ao atualizar compartilhamento:", error);
    return { success: false, error: error.message };
  }
}

export async function unshareList(
  listId: string,
  ownerUserId: string
): Promise<OperationResult> {
  try {
    const listRef = doc(db, "shopping_lists", listId);
    const listSnap = await getDoc(listRef);

    if (!listSnap.exists()) {
      return { success: false, error: "Lista não encontrada" };
    }

    const listData = listSnap.data();

    if (listData.userId !== ownerUserId && listData.ownerId !== ownerUserId) {
      return { success: false, error: "Apenas o criador pode remover compartilhamento" };
    }

    await updateDoc(listRef, {
      sharedWith: [],
      lastEditedAt: serverTimestamp(),
    });

    logger.info("Lista não é mais compartilhada", { listId });

    return { success: true };
  } catch (error: any) {
    logger.error("Erro ao remover compartilhamento:", error);
    return { success: false, error: error.message };
  }
}

export async function leaveSharedList(
  listId: string,
  userId: string
): Promise<OperationResult> {
  try {
    const listRef = doc(db, "shopping_lists", listId);
    const listSnap = await getDoc(listRef);

    if (!listSnap.exists()) {
      return { success: false, error: "Lista não encontrada" };
    }

    const listData = listSnap.data();

    if (listData.userId === userId || listData.ownerId === userId) {
      return { success: false, error: "Você é o dono desta lista. Use a opção de descompartilhar." };
    }

    if (!listData.sharedWith || !listData.sharedWith.includes(userId)) {
      return { success: false, error: "Você não tem acesso a esta lista" };
    }

    await updateDoc(listRef, {
      sharedWith: arrayRemove(userId),
      lastEditedAt: serverTimestamp(),
    });

    logger.info("Usuário saiu da lista compartilhada", { listId, userId });

    return { success: true };
  } catch (error: any) {
    logger.error("Erro ao sair da lista compartilhada:", error);
    return { success: false, error: error.message };
  }
}

export async function getSharedWithMeLists(userId: string): Promise<ShoppingList[]> {
  try {
    const q = query(
      collection(db, "shopping_lists"),
      where("sharedWith", "array-contains", userId)
    );

    const snapshot = await getDocs(q);
    const lists: ShoppingList[] = [];

    snapshot.forEach((doc) => {
      const data = doc.data();
      lists.push({
        id: doc.id,
        userId: data.userId,
        name: data.name,
        description: data.description,
        items: data.items || [],
        total_estimated_cost: data.total_estimated_cost || 0,
        created_from_invoice: data.created_from_invoice,
        status: data.status,
        iconFamily: data.iconFamily,
        icon: data.icon,
        created_at: data.created_at,
        updated_at: data.updated_at,
        sharedWith: data.sharedWith || [],
        ownerId: data.ownerId || data.userId,
        lastEditedBy: data.lastEditedBy,
        lastEditedAt: data.lastEditedAt,
        lastEditedByName: data.lastEditedByName,
      });
    });

    return lists;
  } catch (error) {
    logger.error("Erro ao buscar listas compartilhadas:", error);
    return [];
  }
}

export function subscribeToSharedWithMeLists(
  userId: string,
  onUpdate: (lists: ShoppingList[]) => void
): () => void {
  const q = query(
    collection(db, "shopping_lists"),
    where("sharedWith", "array-contains", userId)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const lists: ShoppingList[] = [];

      snapshot.forEach((doc) => {
        const data = doc.data();
        lists.push({
          id: doc.id,
          userId: data.userId,
          name: data.name,
          description: data.description,
          items: data.items || [],
          total_estimated_cost: data.total_estimated_cost || 0,
          created_from_invoice: data.created_from_invoice,
          status: data.status,
          iconFamily: data.iconFamily,
          icon: data.icon,
          created_at: data.created_at,
          updated_at: data.updated_at,
          sharedWith: data.sharedWith || [],
          ownerId: data.ownerId || data.userId,
          lastEditedBy: data.lastEditedBy,
          lastEditedAt: data.lastEditedAt,
          lastEditedByName: data.lastEditedByName,
        });
      });

      onUpdate(lists);
    },
    (error) => {

      if (error.code === 'permission-denied') {
        logger.info(`⚠️ Sem permissão para listar listas compartilhadas`);
        onUpdate([]);
      } else {
        logger.error("Erro no listener de listas compartilhadas:", error);
      }
    }
  );
}

export async function getListsSharedByMe(userId: string): Promise<ShoppingList[]> {
  try {
    const q = query(
      collection(db, "shopping_lists"),
      where("userId", "==", userId),
      where("sharedWith", "!=", null)
    );

    const snapshot = await getDocs(q);
    const lists: ShoppingList[] = [];

    snapshot.forEach((doc) => {
      const data = doc.data();

      if (data.sharedWith && data.sharedWith.length > 0) {
        lists.push({
          id: doc.id,
          userId: data.userId,
          name: data.name,
          description: data.description,
          items: data.items || [],
          total_estimated_cost: data.total_estimated_cost || 0,
          created_from_invoice: data.created_from_invoice,
          status: data.status,
          iconFamily: data.iconFamily,
          icon: data.icon,
          created_at: data.created_at,
          updated_at: data.updated_at,
          sharedWith: data.sharedWith,
          ownerId: data.ownerId || data.userId,
          lastEditedBy: data.lastEditedBy,
          lastEditedAt: data.lastEditedAt,
          lastEditedByName: data.lastEditedByName,
        });
      }
    });

    return lists;
  } catch (error) {
    logger.error("Erro ao buscar listas compartilhadas pelo usuário:", error);
    return [];
  }
}

export async function updateListEditInfo(
  listId: string,
  userId: string,
  userName: string
): Promise<OperationResult> {
  try {
    const listRef = doc(db, "shopping_lists", listId);

    await updateDoc(listRef, {
      lastEditedBy: userId,
      lastEditedByName: userName,
      lastEditedAt: serverTimestamp(),
      updated_at: serverTimestamp(),
    });

    return { success: true };
  } catch (error: any) {
    logger.error("Erro ao atualizar informações de edição:", error);
    return { success: false, error: error.message };
  }
}

export async function hasListAccess(listId: string, userId: string): Promise<boolean> {
  try {
    const listRef = doc(db, "shopping_lists", listId);
    const listSnap = await getDoc(listRef);

    if (!listSnap.exists()) {
      return false;
    }

    const data = listSnap.data();

    if (data.userId === userId) {
      return true;
    }

    if (data.ownerId === userId) {
      return true;
    }

    if (data.sharedWith && Array.isArray(data.sharedWith)) {
      return data.sharedWith.includes(userId);
    }

    return false;
  } catch (error) {
    logger.error("Erro ao verificar acesso à lista:", error);
    return false;
  }
}

export async function getSharedUsersInfo(userIds: string[]): Promise<{
  uid: string;
  name: string;
  email: string;
}[]> {
  try {
    const users = [];

    for (const uid of userIds) {
      const userDoc = await getDoc(doc(db, "users", uid));
      if (userDoc.exists()) {
        const data = userDoc.data();
        users.push({
          uid,
          name: data.displayName || "Usuário",
          email: data.email || "",
        });
      }
    }

    return users;
  } catch (error) {
    logger.error("Erro ao buscar informações dos usuários:", error);
    return [];
  }
}

export function subscribeToSharedList(
  listId: string,
  onUpdate: (list: ShoppingList) => void
): () => void {
  const listRef = doc(db, "shopping_lists", listId);

  return onSnapshot(
    listRef,
    (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.data();
        onUpdate({
          id: snapshot.id,
          userId: data.userId,
          name: data.name,
          description: data.description,
          items: data.items || [],
          total_estimated_cost: data.total_estimated_cost || 0,
          created_from_invoice: data.created_from_invoice,
          status: data.status,
          iconFamily: data.iconFamily,
          icon: data.icon,
          created_at: data.created_at,
          updated_at: data.updated_at,
          sharedWith: data.sharedWith || [],
          ownerId: data.ownerId || data.userId,
          lastEditedBy: data.lastEditedBy,
          lastEditedAt: data.lastEditedAt,
          lastEditedByName: data.lastEditedByName,
        });
      }
    },
    (error) => {

      if (error.code === 'permission-denied') {
        logger.info(`⚠️ Sem permissão para acessar lista ${listId} - provavelmente foi descompartilhada`);
      } else {
        logger.error(`Erro no listener da lista ${listId}:`, error);
      }
    }
  );
}

export function isListOwner(list: ShoppingList, userId: string): boolean {
  return list.userId === userId || list.ownerId === userId;
}

export function isListShared(list: ShoppingList): boolean {
  return !!(list.sharedWith && list.sharedWith.length > 0);
}

export async function removeUserFromAllSharedLists(
  ownerUserId: string,
  removedUserId: string
): Promise<OperationResult> {
  try {
    const listsQuery = query(
      collection(db, "shopping_lists"),
      where("userId", "==", ownerUserId)
    );
    const listsSnap = await getDocs(listsQuery);

    const updatePromises: Promise<void>[] = [];

    listsSnap.docs.forEach((docSnap) => {
      const listData = docSnap.data();

      if (listData.sharedWith && listData.sharedWith.includes(removedUserId)) {
        const listRef = doc(db, "shopping_lists", docSnap.id);
        updatePromises.push(
          updateDoc(listRef, {
            sharedWith: arrayRemove(removedUserId),
          })
        );
      }
    });

    await Promise.all(updatePromises);

    logger.info(`Usuário ${removedUserId} removido de todas as listas de ${ownerUserId}`);

    return { success: true };
  } catch (error: any) {
    logger.error("Erro ao remover usuário de listas compartilhadas:", error);
    return { success: false, error: error.message };
  }
}

export function getLastEditedText(list: ShoppingList, currentUserId: string): string {
  if (!list.lastEditedBy || !list.lastEditedAt) {
    return "";
  }

  const editor = list.lastEditedBy === currentUserId ? "Você" : list.lastEditedByName || "Alguém";

  const date = list.lastEditedAt?.toDate?.() || new Date(list.lastEditedAt);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  let timeText = "";
  if (diffMins < 1) {
    timeText = "agora mesmo";
  } else if (diffMins < 60) {
    timeText = `há ${diffMins}min`;
  } else if (diffHours < 24) {
    timeText = `há ${diffHours}h`;
  } else if (diffDays < 7) {
    timeText = `há ${diffDays}d`;
  } else {
    timeText = date.toLocaleDateString("pt-BR");
  }

  return `${editor} editou ${timeText}`;
}
