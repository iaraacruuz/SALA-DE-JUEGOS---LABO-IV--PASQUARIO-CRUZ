import { Component, OnInit, signal, computed, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';

import { supabase } from '../../supabase-client'; 
import { User } from '@supabase/supabase-js'; 
import { ChangeDetectionStrategy } from '@angular/core';

import { SupabaseService } from '../../supabase.service'; 


interface GameResult {
  id: string; 
  game: string; 
  score: number; 
  user_id: string; 
  user_email: string; 
  created_at: string; 
}

@Component({
  selector: 'app-home',
  templateUrl: './home.component.html', 
  styleUrls: ['./home.component.css'],  
  standalone: true,
  imports: [CommonModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomeComponent implements OnInit {

  user = signal<User | null>(null);


  leaderboard = signal<GameResult[]>([]);
  isLoadingResults = signal(true);


  userId = computed(() => this.user()?.id || 'anonymous');
  userEmail = computed(() => this.user()?.email || 'cargando@supabase.com');

  // Inyecta servicios
  private router = inject(Router);

  private supabaseService = inject(SupabaseService); 

  // menu lateral
  navItems = [
    { label: 'Home', path: '/home', icon: '🏠' },
    { label: 'Chat', path: '/chat', icon: '💬' },
    { label: 'Quién Soy', path: '/quien-soy', icon: '🧑‍💻' },
  ];

  // Datos de las tarjetas de juego
  gameCards = [
    { title: 'Ahorcado', path: 'juegos/ahorcado', icon: '🧠', description: 'Adivina la palabra antes de que se agote la paciencia.' },
    { title: 'Mayor o Menor', path: 'juegos/mayor-menor', icon: '🃏', description: 'Predice si la siguiente carta será más alta o más baja.' },
    { title: 'Preguntados', path: 'juegos/preguntados', icon: '🌍', description: 'Responde preguntas de cultura general y demuestra tu conocimiento.' },
    { title: 'Calculadora Rápida', path: 'juegos/calculadora-rapida', icon: '➕', description: 'Resuelve operaciones simples bajo presión. ¡Solo tienes 60 segundos!' },
  ];

  ngOnInit(): void {
    // 1. la sesión actual
    supabase.auth.getSession().then(({ data }) => {
      this.user.set(data.session?.user ?? null);
      this.loadLeaderboard(); 
    });

    //  Se suscribe a los cambios de estado 
    supabase.auth.onAuthStateChange((_event, session) => {
      this.user.set(session?.user ?? null);
      this.loadLeaderboard();
    });
  }

  /**
    Carga el Top 10 de resultados de juego usando el SupabaseService. */
  async loadLeaderboard(): Promise<void> {
    this.isLoadingResults.set(true);

    // Llama al servicio centralizado para obtener los datos de la tabla 'scores'
    const data = await this.supabaseService.getTopTenScores();

    // El error ya se maneja dentro del servicio
    this.leaderboard.set(data as GameResult[]);
    this.isLoadingResults.set(false);
  }

  /**
   cierre de sesión con Supabase.
    */
  async logout(): Promise<void> {
    const { error } = await supabase.auth.signOut();
    if (!error) {
      // Navega al login; el AuthGuard se encargará de mantener la protección de rutas
      this.router.navigateByUrl('/login');
    } else {
      console.error('Error al cerrar sesión:', error);
    }
  }

  /**
     Navega a la ruta del juego especificado
    */
  navigateToGame(gamePath: string): void {
    // Usa navigateByUrl para ir directamente a la ruta protegida (ej: /juegos/calculadora-rapida)
    this.router.navigateByUrl(gamePath);
  }

  /**
    * obtener el ID de la ruta activa para resaltar el nav-link
    */
  isCurrentRoute(path: string): boolean {
    // Comprueba si la URL actual incluye el path
    return this.router.url.includes(path);
  }

  /**
    * Formatea la fecha y hora de Supabase 
    */
  formatDate(timestamp: string): string {
    if (!timestamp) return 'N/A';

    return new Date(timestamp).toLocaleString('es-AR', {
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }
}
