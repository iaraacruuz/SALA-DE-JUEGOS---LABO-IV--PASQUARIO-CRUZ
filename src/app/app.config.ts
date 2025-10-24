import { ApplicationConfig, provideZoneChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';

// Usamos las rutas de tu archivo './app.routes'
import { routes } from './app.routes'; 

// ** Dependencias de Firebase **
// Usamos las funciones de provisión directamente en el array de providers.
import { initializeApp, provideFirebaseApp } from '@angular/fire/app';
import { getAuth, provideAuth } from '@angular/fire/auth';
import { getFirestore, provideFirestore } from '@angular/fire/firestore';

// 🚨 Reemplaza con tus credenciales REALES de Firebase
const firebaseConfig = {
  apiKey: "TU_API_KEY_DE_FIREBASE",
  authDomain: "TU_AUTH_DOMAIN",
  projectId: "TU_PROJECT_ID",
  storageBucket: "TU_STORAGE_BUCKET",
  messagingSenderId: "TU_MESSAGING_SENDER_ID",
  appId: "TU_APP_ID"
};


export const appConfig: ApplicationConfig = {
  providers: [
    // --- Tu Configuración Original ---
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideHttpClient(),
    
    // Router (Necesario para que el Router y el AuthGuard funcionen)
    provideRouter(routes), 
    
    // --- Configuración de Firebase (CORREGIDA) ---
    // NO usamos importProvidersFrom. Usamos las funciones directamente.
    
    // 1. Inicialización de la App principal de Firebase
    provideFirebaseApp(() => initializeApp(firebaseConfig)),
    
    // 2. Provisión de Auth (Requerido por tu AuthService)
    provideAuth(() => getAuth()),
    
    // 3. Provisión de Firestore (Requerido por tu AuthService)
    provideFirestore(() => getFirestore()),
  ]
};