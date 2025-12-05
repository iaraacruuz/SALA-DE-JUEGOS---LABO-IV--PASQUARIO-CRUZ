import { ApplicationConfig, provideZoneChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';

// Usamos las rutas de tu archivo './app.routes'
import { routes } from './app.routes'; 

// ** Dependencias de Firebase **
import { initializeApp, provideFirebaseApp } from '@angular/fire/app';
import { getAuth, provideAuth } from '@angular/fire/auth';
import { getFirestore, provideFirestore } from '@angular/fire/firestore';

// Importar configuración de Firebase
import { firebaseConfig } from '../firebase.config';

export const appConfig: ApplicationConfig = {
  providers: [
    // --- Tu Configuración Original ---
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideHttpClient(),
    
    // Router (Necesario para que el Router y el AuthGuard funcionen)
    provideRouter(routes), 
    
    // --- Configuración de Firebase ---
    // 1. Inicialización de la App principal de Firebase
    provideFirebaseApp(() => initializeApp(firebaseConfig)),
    
    // 2. Provisión de Auth
    provideAuth(() => getAuth()),
    
    // 3. Provisión de Firestore
    provideFirestore(() => getFirestore()),
  ]
};