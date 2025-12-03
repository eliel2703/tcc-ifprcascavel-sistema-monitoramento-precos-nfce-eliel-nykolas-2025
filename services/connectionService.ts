

import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  where,
  orderBy,
  onSnapshot,
  serverTimestamp,
  writeBatch,
} from "firebase/firestore";
import { db } from "../config/firebaseConfig";
import { logger } from "../utils/logger";
import type {
  Connection,
  ConnectionRequest,
  ConnectionStats,
  PublicUserInfo,
} from "../types/connections";

interface OperationResult {
  success: boolean;
  error?: string;
  data?: any;
}

export function generateUniqueCode(): string {
  const characters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += characters.charAt(Math.floor(Math.random() * characters.length));
  }
  return code;
}

export async function sendConnectionRequest(
  request: ConnectionRequest
): Promise<OperationResult> {
  try {
    const { fromUserId, toUserId, fromUserName, fromUserEmail, connectionMethod = "email" } = request;

    if (fromUserId === toUserId) {
      return { success: false, error: "Você não pode se conectar consigo mesmo" };
    }

    const existingConnection = await checkExistingConnection(fromUserId, toUserId);
    if (existingConnection) {
      return { success: false, error: "Já existe uma conexão ou solicitação com este usuário" };
    }

    const batch = writeBatch(db);

    const senderConnectionRef = doc(
      collection(db, `users/${fromUserId}/connections`)
    );
    batch.set(senderConnectionRef, {
      connectionUserId: toUserId,
      status: "pending",
      requestedAt: serverTimestamp(),
      notificationSeen: true,
      direction: "sent",
      connectionMethod,
    });

    const receiverConnectionRef = doc(
      collection(db, `users/${toUserId}/connections`)
    );
    batch.set(receiverConnectionRef, {
      connectionUserId: fromUserId,
      status: "pending",
      requestedAt: serverTimestamp(),
      notificationSeen: false,
      direction: "received",
      fromUserName,
      fromUserEmail,
      connectionMethod,
    });

    await batch.commit();

    logger.info("Solicitação de conexão enviada com sucesso", {
      from: fromUserId,
      to: toUserId,
      method: connectionMethod,
    });

    return { success: true };
  } catch (error: any) {
    logger.error("Erro ao enviar solicitação de conexão:", error);
    return { success: false, error: error.message };
  }
}

async function checkExistingConnection(
  userId1: string,
  userId2: string
): Promise<boolean> {
  try {
    const q = query(
      collection(db, `users/${userId1}/connections`),
      where("connectionUserId", "==", userId2)
    );
    const snapshot = await getDocs(q);
    return !snapshot.empty;
  } catch (error) {
    logger.error("Erro ao verificar conexão existente:", error);
    return false;
  }
}

export async function acceptConnectionRequest(
  userId: string,
  connectionId: string
): Promise<OperationResult> {
  try {

    const connectionRef = doc(db, `users/${userId}/connections`, connectionId);
    const connectionSnap = await getDoc(connectionRef);

    if (!connectionSnap.exists()) {
      return { success: false, error: "Solicitação não encontrada" };
    }

    const connectionData = connectionSnap.data();
    const otherUserId = connectionData.connectionUserId;
    const connectionMethod = connectionData.connectionMethod || "email";

    const userDoc = await getDoc(doc(db, "users", userId));
    const userData = userDoc.data();

    const batch = writeBatch(db);

    batch.update(connectionRef, {
      status: "accepted",
      acceptedAt: serverTimestamp(),
      notificationSeen: true,
    });

    const q = query(
      collection(db, `users/${otherUserId}/connections`),
      where("connectionUserId", "==", userId)
    );
    const otherConnectionSnap = await getDocs(q);

    if (!otherConnectionSnap.empty) {
      const otherConnectionRef = otherConnectionSnap.docs[0].ref;
      batch.update(otherConnectionRef, {
        status: "accepted",
        acceptedAt: serverTimestamp(),
        notificationSeen: false,
        acceptedByName: userData?.displayName || "Usuário",
      });
    }

    await batch.commit();

    logger.info("Solicitação de conexão aceita", { userId, connectionId, method: connectionMethod });

    return { success: true };
  } catch (error: any) {
    logger.error("Erro ao aceitar solicitação:", error);
    return { success: false, error: error.message };
  }
}

export async function rejectConnectionRequest(
  userId: string,
  connectionId: string
): Promise<OperationResult> {
  try {
    const connectionRef = doc(db, `users/${userId}/connections`, connectionId);
    const connectionSnap = await getDoc(connectionRef);

    if (!connectionSnap.exists()) {
      return { success: false, error: "Solicitação não encontrada" };
    }

    const connectionData = connectionSnap.data();
    const otherUserId = connectionData.connectionUserId;

    const batch = writeBatch(db);

    batch.delete(connectionRef);

    const q = query(
      collection(db, `users/${otherUserId}/connections`),
      where("connectionUserId", "==", userId)
    );
    const otherConnectionSnap = await getDocs(q);

    if (!otherConnectionSnap.empty) {
      const otherConnectionRef = otherConnectionSnap.docs[0].ref;
      batch.update(otherConnectionRef, {
        status: "rejected",
        rejectedAt: serverTimestamp(),
      });
    }

    await batch.commit();

    logger.info("Solicitação de conexão rejeitada", { userId, connectionId });

    return { success: true };
  } catch (error: any) {
    logger.error("Erro ao rejeitar solicitação:", error);
    return { success: false, error: error.message };
  }
}

export async function removeConnection(
  userId: string,
  connectionId: string
): Promise<OperationResult> {
  try {
    const connectionRef = doc(db, `users/${userId}/connections`, connectionId);
    const connectionSnap = await getDoc(connectionRef);

    if (!connectionSnap.exists()) {
      return { success: false, error: "Conexão não encontrada" };
    }

    const connectionData = connectionSnap.data();
    const otherUserId = connectionData.connectionUserId;

    const batch = writeBatch(db);

    batch.delete(connectionRef);

    const q = query(
      collection(db, `users/${otherUserId}/connections`),
      where("connectionUserId", "==", userId)
    );
    const otherConnectionSnap = await getDocs(q);

    if (!otherConnectionSnap.empty) {
      otherConnectionSnap.docs.forEach((doc) => {
        batch.delete(doc.ref);
      });
    }

    await batch.commit();

    const { removeUserFromAllSharedLists } = await import("./sharedListsService");

    await removeUserFromAllSharedLists(userId, otherUserId);

    await removeUserFromAllSharedLists(otherUserId, userId);

    logger.info("Conexão removida e listas descompartilhadas em ambos os sentidos", { userId, otherUserId });

    return { success: true };
  } catch (error: any) {
    logger.error("Erro ao remover conexão:", error);
    return { success: false, error: error.message };
  }
}

export async function getConnections(userId: string): Promise<Connection[]> {
  try {
    const q = query(
      collection(db, `users/${userId}/connections`),
      where("status", "==", "accepted"),
      orderBy("acceptedAt", "desc")
    );

    const snapshot = await getDocs(q);
    const connections: Connection[] = [];

    for (const docSnap of snapshot.docs) {
      const data = docSnap.data();

      const userDoc = await getDoc(doc(db, "users", data.connectionUserId));
      const userData = userDoc.data();

      connections.push({
        id: docSnap.id,
        connectionUserId: data.connectionUserId,
        status: data.status,
        requestedAt: data.requestedAt?.toDate() || new Date(),
        acceptedAt: data.acceptedAt?.toDate(),
        notificationSeen: data.notificationSeen || false,
        userName: userData?.displayName || "Usuário",
        userEmail: userData?.email || "",
      });
    }

    return connections;
  } catch (error) {
    logger.error("Erro ao buscar conexões:", error);
    return [];
  }
}

export async function getPendingRequests(userId: string): Promise<Connection[]> {
  try {
    const q = query(
      collection(db, `users/${userId}/connections`),
      where("status", "==", "pending"),
      where("direction", "==", "received"),
      orderBy("requestedAt", "desc")
    );

    const snapshot = await getDocs(q);
    const requests: Connection[] = [];

    for (const docSnap of snapshot.docs) {
      const data = docSnap.data();

      const userDoc = await getDoc(doc(db, "users", data.connectionUserId));
      const userData = userDoc.data();

      requests.push({
        id: docSnap.id,
        connectionUserId: data.connectionUserId,
        status: data.status,
        requestedAt: data.requestedAt?.toDate() || new Date(),
        notificationSeen: data.notificationSeen || false,
        userName: userData?.displayName || data.fromUserName || "Usuário",
        userEmail: userData?.email || data.fromUserEmail || "",
      });
    }

    return requests;
  } catch (error) {
    logger.error("Erro ao buscar solicitações pendentes:", error);
    return [];
  }
}

export async function getSentRequests(userId: string): Promise<Connection[]> {
  try {
    const q = query(
      collection(db, `users/${userId}/connections`),
      where("status", "==", "pending"),
      where("direction", "==", "sent"),
      orderBy("requestedAt", "desc")
    );

    const snapshot = await getDocs(q);
    const requests: Connection[] = [];

    for (const docSnap of snapshot.docs) {
      const data = docSnap.data();

      const userDoc = await getDoc(doc(db, "users", data.connectionUserId));
      const userData = userDoc.data();

      requests.push({
        id: docSnap.id,
        connectionUserId: data.connectionUserId,
        status: data.status,
        requestedAt: data.requestedAt?.toDate() || new Date(),
        notificationSeen: data.notificationSeen || true,
        userName: userData?.displayName || "Usuário",
        userEmail: userData?.email || "",
      });
    }

    return requests;
  } catch (error) {
    logger.error("Erro ao buscar solicitações enviadas:", error);
    return [];
  }
}

export async function searchUserByEmail(email: string): Promise<PublicUserInfo | null> {
  try {
    const q = query(
      collection(db, "users"),
      where("email", "==", email.toLowerCase())
    );

    const snapshot = await getDocs(q);

    if (snapshot.empty) {
      return null;
    }

    const doc = snapshot.docs[0];
    const data = doc.data();

    return {
      uid: doc.id,
      displayName: data.displayName || "Usuário",
      email: data.email,
      uniqueCode: data.uniqueCode,
    };
  } catch (error) {
    logger.error("Erro ao buscar usuário por email:", error);
    return null;
  }
}

export async function searchUserByCode(code: string): Promise<PublicUserInfo | null> {
  try {
    const q = query(
      collection(db, "users"),
      where("uniqueCode", "==", code.toUpperCase())
    );

    const snapshot = await getDocs(q);

    if (snapshot.empty) {
      return null;
    }

    const doc = snapshot.docs[0];
    const data = doc.data();

    return {
      uid: doc.id,
      displayName: data.displayName || "Usuário",
      email: data.email,
      uniqueCode: data.uniqueCode,
    };
  } catch (error) {
    logger.error("Erro ao buscar usuário por código:", error);
    return null;
  }
}

export async function getConnectionStats(userId: string): Promise<ConnectionStats> {
  try {
    const connectionsRef = collection(db, `users/${userId}/connections`);

    const [accepted, pendingReceived, pendingSent] = await Promise.all([
      getDocs(query(connectionsRef, where("status", "==", "accepted"))),
      getDocs(
        query(
          connectionsRef,
          where("status", "==", "pending"),
          where("direction", "==", "received")
        )
      ),
      getDocs(
        query(
          connectionsRef,
          where("status", "==", "pending"),
          where("direction", "==", "sent")
        )
      ),
    ]);

    return {
      totalConnections: accepted.size,
      pendingRequests: pendingReceived.size,
      sentRequests: pendingSent.size,
    };
  } catch (error) {
    logger.error("Erro ao buscar estatísticas de conexões:", error);
    return {
      totalConnections: 0,
      pendingRequests: 0,
      sentRequests: 0,
    };
  }
}

export async function markConnectionsAsSeen(
  userId: string,
  connectionIds: string[]
): Promise<OperationResult> {
  try {
    const batch = writeBatch(db);

    connectionIds.forEach((id) => {
      const ref = doc(db, `users/${userId}/connections`, id);
      batch.update(ref, { notificationSeen: true });
    });

    await batch.commit();

    return { success: true };
  } catch (error: any) {
    logger.error("Erro ao marcar notificações como vistas:", error);
    return { success: false, error: error.message };
  }
}

export function subscribeToConnections(
  userId: string,
  onUpdate: (connections: Connection[]) => void
): () => void {
  const q = query(
    collection(db, `users/${userId}/connections`),
    orderBy("requestedAt", "desc")
  );

  return onSnapshot(q, async (snapshot) => {
    const connections: Connection[] = [];

    for (const docSnap of snapshot.docs) {
      const data = docSnap.data();

      const userDoc = await getDoc(doc(db, "users", data.connectionUserId));
      const userData = userDoc.data();

      connections.push({
        id: docSnap.id,
        connectionUserId: data.connectionUserId,
        status: data.status,
        requestedAt: data.requestedAt?.toDate() || new Date(),
        acceptedAt: data.acceptedAt?.toDate(),
        rejectedAt: data.rejectedAt?.toDate(),
        notificationSeen: data.notificationSeen || false,
        userName: userData?.displayName || data.fromUserName || "Usuário",
        userEmail: userData?.email || data.fromUserEmail || "",
      });
    }

    onUpdate(connections);
  });
}
