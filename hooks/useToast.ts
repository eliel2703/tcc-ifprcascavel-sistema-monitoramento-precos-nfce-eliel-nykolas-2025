import { useState, useCallback } from "react";
import type { ToastType } from "../components/ui/Toast";


interface ToastState {
  visible: boolean;
  type: ToastType;
  message: string;
  description?: string;
}


export function useToast() {
  const [toast, setToast] = useState<ToastState>({
    visible: false,
    type: "info",
    message: "",
    description: undefined,
  });

  
  const showSuccess = useCallback((message: string, description?: string) => {
    setToast({
      visible: true,
      type: "success",
      message,
      description,
    });
  }, []);

  
  const showError = useCallback((message: string, description?: string) => {
    setToast({
      visible: true,
      type: "error",
      message,
      description,
    });
  }, []);

  
  const showWarning = useCallback((message: string, description?: string) => {
    setToast({
      visible: true,
      type: "warning",
      message,
      description,
    });
  }, []);

  
  const showInfo = useCallback((message: string, description?: string) => {
    setToast({
      visible: true,
      type: "info",
      message,
      description,
    });
  }, []);

  
  const hideToast = useCallback(() => {
    setToast((prev) => ({ ...prev, visible: false }));
  }, []);

  return {
    toast,
    showSuccess,
    showError,
    showWarning,
    showInfo,
    hideToast,
  };
}
