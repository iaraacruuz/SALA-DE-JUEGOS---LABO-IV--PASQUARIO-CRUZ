import { Component, computed, inject, signal, OnInit, OnDestroy } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, NavigationEnd } from '@angular/router'; 
import { CommonModule, TitleCasePipe } from '@angular/common'; 
import { SupabaseRankingService } from '../../services/supabase-ranking.service';
import { Subscription } from 'rxjs'; 
import { SupabaseService } from '../../services/supabase.service'; 
import { User, AuthChangeEvent } from '@supabase/supabase-js';
import { ConfirmationModalComponent } from '../../shared/confirmation-modal/confirmation-modal.component';

const ADMIN_EMAIL = 'marabelcruz@hotmail.com';

interface NavItem {
  label: string;
  path: string;
  icon: string;
  adminOnly?: boolean;
}

interface GameCard {
  title: string;
  description: string;
  path: string;
  icon: string;
}

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, TitleCasePipe, ConfirmationModalComponent], 
  templateUrl: './home.component.html', 
  styleUrls: ['./home.component.css'] 
})
export class HomeComponent implements OnInit, OnDestroy { 
  private router = inject(Router);
  private supabaseService = inject(SupabaseService); 
  private rankingService = inject(SupabaseRankingService); 

  private routerSubscription!: Subscription; 
  private authSubscription: any;
  
  userEmail = this.rankingService.currentUserEmail;
  userId = this.rankingService.currentUserId;
  isAdmin = false;
  showLogoutModal = false;

  navItems: NavItem[] = [
    { label: 'Inicio', path: '/home', icon: '🏠' },
    { label: 'Encuesta', path: '/juegos/encuesta', icon: '📋' }, 
    { label: 'Quién Soy', path: '/quien-soy', icon: '👤' },
    { label: 'Chat', path: '/chat', icon: '💬' }, 
  ];
  
  private adminNavItem: NavItem = { 
    label: 'Admin Respuestas', 
    path: '/admin/respuestas', 
    icon: '🔑',
    adminOnly: true
  };

  gameCards: GameCard[] = [
    { title: 'Ahorcado', description: 'Adivina la palabra oculta antes de que se agote tu suerte.', path: '/juegos/ahorcado', icon: '🎯' },
    { title: 'Preguntados', description: 'Demuestra tu conocimiento con preguntas de cultura general.', path: '/juegos/preguntados', icon: '🌎' },
    { title: 'Mayor o Menor', description: 'Predice si la siguiente carta será mayor o menor.', path: '/juegos/mayor-menor', icon: '🃏' },
    { title: 'Calculadora Rápida', description: 'Resuelve operaciones sencillas contra el reloj.', path: '/juegos/calculadora-rapida', icon: '🧮' },
    { title: 'Encuesta', description: 'Comparte tu opinión sobre nuestros juegos y servicios.', path: '/juegos/encuesta', icon: '📊' },
  ];
  
  ngOnInit(): void {
    this.authSubscription = this.supabaseService.supabaseClient.auth.onAuthStateChange(
      (event: AuthChangeEvent, session: any) => {
        if (session?.user) {
          this.checkAdminStatus(session.user);
        } else {
          this.isAdmin = false;
          this.updateNavItems(null);
        }
      }
    ).data.subscription;
  }
  
  ngOnDestroy(): void {
    if (this.routerSubscription) {
      this.routerSubscription.unsubscribe();
    }
    if (this.authSubscription) {
      this.authSubscription.unsubscribe();
    }
  }

  checkAdminStatus(user: User | null) {
    const newIsAdmin = user?.email === ADMIN_EMAIL;
    
    if (newIsAdmin !== this.isAdmin) {
      this.isAdmin = newIsAdmin;
      this.updateNavItems(newIsAdmin ? this.adminNavItem : null);
    }
  }

  updateNavItems(adminItem: NavItem | null) {
    const baseNavItems = this.navItems.filter(item => !item.adminOnly);
    
    if (adminItem) {
      this.navItems = [...baseNavItems, adminItem];
    } else {
      this.navItems = baseNavItems;
    }
  }

  formatUserDisplay(email: string | null): string {
    if (!email || email === 'anonymous@game.com' || email === this.rankingService.anonEmail) {
      return 'Anónimo';
    }
    
    const parts = email.split('@');
    return parts[0]; 
  }

  requestLogout(): void {
    this.showLogoutModal = true;
  }

  async confirmLogout(): Promise<void> {
    this.showLogoutModal = false;
    try {
      await this.rankingService.logout(); 
      this.router.navigate(['/login']); 
    } catch (error) {
      console.error('Error al cerrar sesión:', error);
    }
  }

  cancelLogout(): void {
    this.showLogoutModal = false;
  }

  async logout(): Promise<void> {
    try {
      await this.rankingService.logout(); 
      this.router.navigate(['/login']); 
    } catch (error) {
      console.error('Error al cerrar sesión:', error);
    }
  }
}
