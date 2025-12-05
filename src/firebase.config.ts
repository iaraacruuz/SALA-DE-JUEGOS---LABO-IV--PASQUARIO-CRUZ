// src/firebase.config.ts
import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";
import { getMessaging } from "firebase/messaging";

// Configuración de Firebase para el proyecto SalaDeJuegos
export const firebaseConfig = {
    apiKey: "AIzaSyAyCNKbDeoTYKmJQTZKw049aZKOa_w8A9I",
    authDomain: "saladejuegos-c5287.firebaseapp.com",
    projectId: "saladejuegos-c5287",
    storageBucket: "saladejuegos-c5287.firebasestorage.app",
    messagingSenderId: "758716081650",
    appId: "1:758716081650:web:f0e38405ab84bc48edb76b",
    measurementId: "G-WSXT8G78B4"
  };

// Inicializar Firebase
export const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);
export const messaging = getMessaging(app);

