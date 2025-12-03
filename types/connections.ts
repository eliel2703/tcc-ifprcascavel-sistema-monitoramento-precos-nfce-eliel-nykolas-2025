export type ConnectionStatus = "pending" | "accepted" | "rejected";

export interface Connection {
  id: string;
  connectionUserId: string;
  status: ConnectionStatus;
  requestedAt: Date;
  acceptedAt?: Date;
  rejectedAt?: Date;
  notificationSeen: boolean;
  userName?: string;
  userEmail?: string;
  connectionMethod?: "email" | "code";
}

export interface ConnectionRequest {
  fromUserId: string;
  toUserId: string;
  fromUserName: string;
  fromUserEmail: string;
  connectionMethod?: "email" | "code";
}

export interface ConnectionNotification {
  id: string;
  type: "request" | "accepted" | "rejected";
  fromUserId: string;
  fromUserName: string;
  fromUserEmail: string;
  createdAt: Date;
  seen: boolean;
}

export interface ConnectionStats {
  totalConnections: number;
  pendingRequests: number;
  sentRequests: number;
}

export interface PublicUserInfo {
  uid: string;
  displayName: string;
  email: string;
  uniqueCode?: string;
}
