

import { GoogleAuthProvider, signInWithCredential } from 'firebase/auth';
import { auth, db } from '../config/firebaseConfig.js';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { logger } from '../utils/logger';
import Constants from 'expo-constants';

const isExpoGo = Constants.appOwnership === 'expo';

export const isRunningInExpoGo = isExpoGo;

let GoogleSignin: any = null;
let statusCodes: any = null;

if (!isExpoGo) {
  try {

    const googleModule = require('@react-native-google-signin/google-signin');
    GoogleSignin = googleModule.GoogleSignin;
    statusCodes = googleModule.statusCodes;

    const GOOGLE_WEB_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;

    GoogleSignin.configure({
      webClientId: GOOGLE_WEB_CLIENT_ID,
      offlineAccess: true,
    });

    logger.info('✅ Google Sign-In configurado (Standalone Build)');

  } catch (error) {
    logger.warn('⚠️ Google Sign-In não disponível neste ambiente');
  }
} else {
  logger.info('📱 Rodando no Expo Go - Google Sign-In desabilitado');
}

export const signInWithGoogle = async () => {

  if (isExpoGo || !GoogleSignin) {
    logger.warn('❌ Google Sign-In não disponível no Expo Go');
    return {
      success: false,
      error: 'Login com Google não está disponível no Expo Go. Use email/senha ou faça um build standalone.',
    };
  }

  try {
    logger.info('🔐 Iniciando Google Sign-In...');

    await GoogleSignin.hasPlayServices();
    const response = await GoogleSignin.signIn();

    logger.info('✅ Usuário autenticado no Google');

    let tokens;
    try {
      tokens = await GoogleSignin.getTokens();
    } catch (tokenError: any) {
      logger.error('❌ Erro ao obter tokens do Google:', tokenError);
      return {
        success: false,
        error: 'Não foi possível completar o login. Por favor, tente novamente.',
      };
    }

    const credential = GoogleAuthProvider.credential(tokens.idToken);

    const userCredential = await signInWithCredential(auth, credential);
    const user = userCredential.user;

    logger.info('✅ Usuário autenticado no Firebase:', user.uid);

    const googleUser = response.data?.user;
    const displayName = user.displayName || googleUser?.name || '';
    const photoURL = user.photoURL || googleUser?.photo || '';

    const userDoc = await getDoc(doc(db, 'users', user.uid));
    const isNewUser = !userDoc.exists();

    if (isNewUser) {
      logger.info('👤 Criando novo usuário no Firestore');

      const uniqueCode = `USR${Date.now().toString().slice(-6)}`;

      await setDoc(doc(db, 'users', user.uid), {
        email: user.email,
        displayName,
        photoURL,
        createdAt: new Date(),
        lastLogin: new Date(),
        authProvider: 'google',
        uniqueCode,
        stats: {
          totalScans: 0,
          totalLists: 0,
          totalSavings: '0,00',
        },
      });
    } else {
      logger.info('👤 Atualizando último login do usuário');

      await setDoc(
        doc(db, 'users', user.uid),
        {
          lastLogin: new Date(),
          displayName,
          photoURL,
        },
        { merge: true }
      );
    }

    return {
      success: true,
      isNewUser,
      user: {
        uid: user.uid,
        email: user.email,
        displayName,
        photoURL,
      },
    };
  } catch (error: any) {
    logger.error('❌ Erro no Google Sign-In:', error);

    if (error.code === 'SIGN_IN_CANCELLED' || error.code === statusCodes.SIGN_IN_CANCELLED) {
      return {
        success: false,
        error: 'Login cancelado',
      };
    }

    if (error.code === statusCodes.IN_PROGRESS) {
      return {
        success: false,
        error: 'Login já em andamento. Aguarde um momento.',
      };
    }

    if (error.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
      return {
        success: false,
        error: 'Google Play Services não disponível. Atualize o Google Play.',
      };
    }

    return {
      success: false,
      error: 'Não foi possível fazer login com o Google. Tente novamente ou use email/senha.',
    };
  }
};

export const signOutGoogle = async () => {

  if (isExpoGo || !GoogleSignin) {
    logger.info('📱 Expo Go: Pulando logout do Google');
    return;
  }

  try {
    await GoogleSignin.signOut();
    logger.info('✅ Logout do Google realizado');
  } catch (error) {
    logger.error('❌ Erro ao fazer logout do Google:', error);
  }
};
