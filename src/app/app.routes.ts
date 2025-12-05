import { Routes } from '@angular/router';

import { LoginComponent } from './login/login.component'; 
import { HomeComponent } from './pages/home/home.component';
import { RegisterComponent } from './pages/register/register.component';
import { QuienSoyComponent } from './pages/quien-soy/quien-soy.component';
import { AuthGuard } from './services/auth.guard'; // Guardian para rutas protegidas


import { adminGuard } from './services/admin.guard'; 

export const routes: Routes = [
  { path: '', redirectTo: 'home', pathMatch: 'full' }, 
  
  // Rutas de autenticación 
  { path: 'login', component: LoginComponent },
  { path: 'register', component: RegisterComponent },
  

  // Rutas protegidas 
  { path: 'home', component: HomeComponent, canActivate: [AuthGuard] },
  { path: 'quien-soy', component: QuienSoyComponent, canActivate: [AuthGuard] },
  


  // 1. Módulo Chat
  { 
    path: 'chat',
    loadChildren: () => import('./pages/chat/chat.module').then(m => m.ChatModule),
    canActivate: [AuthGuard]
  },

 
  { 
    path: 'juegos',
    loadChildren: () => import('./pages/juegos/juegos.module').then(m => m.JuegosModule),
    canActivate: [AuthGuard]
  },

  // 3. Ruta Protegida de Administración 
  {
    path: 'admin/respuestas',
   
    loadComponent: () => import('./pages/survey-responses/survey-responses.component')
        .then(m => (m as any).SurveyResponsesComponent), 
    canActivate: [adminGuard] 
  },


];
