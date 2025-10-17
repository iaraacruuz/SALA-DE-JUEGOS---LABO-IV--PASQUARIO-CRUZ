// src/app/firebase.config.ts
import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";
import { getMessaging } from "firebase/messaging";
// src/firebase.config.ts
export const firebaseConfig = {
    apiKey: "AIzaSyB3BnT6sdk8JzOIB0AJ3MXo7gAP9q3qsQ0",
    authDomain: "pruebaapp-d7cb3.firebaseapp.com",
    projectId: "pruebaapp-d7cb3",
    storageBucket: "pruebaapp-d7cb3.firebasestorage.app",
    messagingSenderId: "1020274997808",
    appId: "1:1020274997808:web:73937675e0ceaae7930bf5",
    measurementId: "G-RKJ1T4VR1D"
  };
  

// Inicializar Firebase
export const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);
// Exporta la instancia de messaging
export const messaging = getMessaging(app);

