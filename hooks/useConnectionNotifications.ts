

import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { subscribeToConnections } from "../services/connectionService";
import type { Connection } from "../types/connections";

export function useConnectionNotifications() {
  const { user } = useAuth();
  const [pendingCount, setPendingCount] = useState(0);
  const [connections, setConnections] = useState<Connection[]>([]);

  useEffect(() => {
    if (!user) {
      setPendingCount(0);
      setConnections([]);
      return;
    }

    const unsubscribe = subscribeToConnections(user.uid, (allConnections) => {
      setConnections(allConnections);


      const pending = allConnections.filter(
        (c) => c.status === "pending" && !c.notificationSeen
      );
      setPendingCount(pending.length);
    });

    return unsubscribe;
  }, [user]);

  return {
    pendingCount,
    connections,
    hasNotifications: pendingCount > 0,
  };
}
