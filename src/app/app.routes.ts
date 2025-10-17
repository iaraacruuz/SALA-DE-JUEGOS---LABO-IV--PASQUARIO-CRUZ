import { Routes } from '@angular/router';
import { LoginComponent } from './login/login.component'; 
import { HomeComponent } from './pages/home/home.component';
import { RegisterComponent } from './pages/register/register.component';
import { QuienSoyComponent } from './pages/quien-soy/quien-soy.component';
import { AuthGuard } from './auth.guard';

export const routes: Routes = [
 
  { path: '', redirectTo: '/login', pathMatch: 'full' }, 
  { path: 'login', component: LoginComponent },
  { path: 'register', component: RegisterComponent },
  

  { path: 'home', component: HomeComponent, canActivate: [AuthGuard] },
  { path: 'quien-soy', component: QuienSoyComponent, canActivate: [AuthGuard] },
  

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

  
  { path: '**', redirectTo: '/login' } 
];
