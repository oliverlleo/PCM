// src/firebaseConfig.ts
import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";

// INSTRUÇÕES PARA O CLIENTE:
// 1. Crie um projeto no Firebase Console (https://console.firebase.google.com/)
// 2. Vá em Configurações do Projeto -> Geral -> Seus aplicativos
// 3. Selecione "Web" (ícone </>) e copie as chaves de configuração
// 4. Cole as chaves abaixo

const firebaseConfig = {
  apiKey: "SUA_API_KEY_AQUI",
  authDomain: "SEU_PROJETO.firebaseapp.com",
  projectId: "SEU_PROJECT_ID",
  storageBucket: "SEU_PROJETO.appspot.com",
  messagingSenderId: "SEU_SENDER_ID",
  appId: "SEU_APP_ID"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);
