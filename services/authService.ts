import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  sendPasswordResetEmail,
  type User,
} from "firebase/auth";
import { doc, getDoc, setDoc, query, collection, where, getDocs } from "firebase/firestore";
import { auth, db } from "../config/firebaseConfig";
import { logger } from "../utils/logger";
import { signOutGoogle } from "./googleAuthService";

async function generateUniqueUserCode(): Promise<string> {
  const characters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let attempts = 0;
  const maxAttempts = 10;

  while (attempts < maxAttempts) {

    let code = "";
    for (let i = 0; i < 6; i++) {
      code += characters.charAt(Math.floor(Math.random() * characters.length));
    }

    const q = query(
      collection(db, "users"),
      where("uniqueCode", "==", code)
    );
    const snapshot = await getDocs(q);

    if (snapshot.empty) {
      return code;
    }

    attempts++;
  }

  return `USR${Date.now().toString().slice(-6)}`;
}

export interface AuthResult {
  success: boolean;
  message?: string;
  error?: string;
  user?: User;
}

export interface UserData {
  uid: string;
  email: string;
  displayName: string;
  createdAt: Date;
  uniqueCode?: string;
  monthlyBudget?: number;
  stats?: {
    totalScans: number;
    totalLists: number;
    totalSavings: string;
  };
}

export const signUp = async (
  email: string,
  password: string,
  displayName: string
): Promise<AuthResult> => {
  try {
    const userCredential = await createUserWithEmailAndPassword(
      auth,
      email,
      password
    );
    const user = userCredential.user;

    await updateProfile(user, {
      displayName: displayName,
    });

    const uniqueCode = await generateUniqueUserCode();

    const userData: UserData = {
      uid: user.uid,
      email: user.email!,
      displayName: displayName,
      createdAt: new Date(),
      uniqueCode: uniqueCode,
      stats: {
        totalScans: 0,
        totalLists: 0,
        totalSavings: "0,00",
      },
    };

    await setDoc(doc(db, "users", user.uid), userData);

    return {
      success: true,
      message: "Seja bem-vindo(a)!",
      user: user,
    };
  } catch (error: any) {
    logger.error("Sign up error:", error);

    let errorMessage = "Erro ao criar conta";

    switch (error.code) {
      case "auth/email-already-in-use":
        errorMessage = "Este email já está cadastrado";
        break;
      case "auth/invalid-email":
        errorMessage = "Email inválido";
        break;
      case "auth/weak-password":
        errorMessage = "A senha deve ter pelo menos 6 caracteres";
        break;
      case "auth/network-request-failed":
        errorMessage = "Erro de conexão. Verifique sua internet";
        break;
      default:
        errorMessage = "Não foi possível criar a conta. Tente novamente";
    }

    return {
      success: false,
      error: errorMessage,
    };
  }
};

export const signIn = async (
  email: string,
  password: string
): Promise<AuthResult> => {
  try {
    const userCredential = await signInWithEmailAndPassword(
      auth,
      email,
      password
    );
    const user = userCredential.user;

    return {
      success: true,
      message: "Login realizado com sucesso!",
      user: user,
    };
  } catch (error: any) {
    logger.error("Sign in error:", error);

    let errorMessage = "Email ou senha incorretos";

    switch (error.code) {
      case "auth/invalid-email":
        errorMessage = "Email inválido";
        break;
      case "auth/too-many-requests":
        errorMessage = "Muitas tentativas de login. Tente novamente mais tarde";
        break;
      case "auth/network-request-failed":
        errorMessage = "Erro de conexão. Verifique sua internet";
        break;

      default:
        errorMessage = "Email ou senha incorretos";
    }

    return {
      success: false,
      error: errorMessage,
    };
  }
};

export const logOut = async (): Promise<AuthResult> => {
  try {

    await signOutGoogle();

    await signOut(auth);
    return {
      success: true,
      message: "Logout realizado com sucesso!",
    };
  } catch (error: any) {
    logger.error("Logout error:", error);
    return {
      success: false,
      error: "Erro ao fazer logout",
    };
  }
};

export const getUserData = async (uid: string): Promise<UserData | null> => {
  try {
    const userDoc = await getDoc(doc(db, "users", uid));
    if (userDoc.exists()) {
      return userDoc.data() as UserData;
    }
    return null;
  } catch (error) {
    logger.error("Error getting user data:", error);
    return null;
  }
};

export const updateMonthlyBudget = async (
  uid: string,
  monthlyBudget: number
): Promise<AuthResult> => {
  try {
    await setDoc(
      doc(db, "users", uid),
      { monthlyBudget },
      { merge: true }
    );

    logger.info(`Orçamento mensal atualizado: R$ ${monthlyBudget}`);
    return {
      success: true,
      message: "Orçamento atualizado com sucesso!",
    };
  } catch (error: any) {
    logger.error("Error updating monthly budget:", error);
    return {
      success: false,
      error: "Erro ao atualizar orçamento",
    };
  }
};

export const resetPassword = async (email: string): Promise<AuthResult> => {
  try {
    await sendPasswordResetEmail(auth, email);

    logger.info(`Email de recuperação enviado para: ${email}`);
    return {
      success: true,
      message: "Email de recuperação enviado com sucesso! Verifique sua caixa de entrada.",
    };
  } catch (error: any) {
    logger.error("Password reset error:", error);

    if (error.code === "auth/user-not-found") {
      return {
        success: false,
        error: "Não existe uma conta com este email",
      };
    }

    if (error.code === "auth/invalid-email") {
      return {
        success: false,
        error: "Email inválido",
      };
    }

    return {
      success: false,
      error: "Erro ao enviar email de recuperação. Tente novamente.",
    };
  }
};

export const updateUserProfile = async (
  uid: string,
  displayName: string,
  currentUser: User
): Promise<AuthResult> => {
  try {

    await updateProfile(currentUser, {
      displayName: displayName,
    });

    await setDoc(
      doc(db, "users", uid),
      { displayName },
      { merge: true }
    );

    logger.info(`Perfil atualizado para o usuário: ${uid}`);
    return {
      success: true,
      message: "Perfil atualizado com sucesso!",
    };
  } catch (error: any) {
    logger.error("Error updating user profile:", error);
    return {
      success: false,
      error: "Erro ao atualizar perfil. Tente novamente.",
    };
  }
};
