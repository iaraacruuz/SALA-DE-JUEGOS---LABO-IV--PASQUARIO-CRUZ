import { inject, Injectable, signal, computed } from '@angular/core';
import { createClient, SupabaseClient, User, AuthChangeEvent } from '@supabase/supabase-js';
import { Observable, BehaviorSubject } from 'rxjs';


export interface Profile {
  id: string;
  user_role: 'user' | 'admin' | null;
  username: string | null;
}

export interface GameResult {
  id?: number;
  created_at?: string;
  user_id: string;
  user_email: string;
  game: string; // Nombre del juego (e.g., 'Ahorcado', 'Mayor o Menor')
  score: number;
}

const RANKING_TABLE = 'game_rankings';

@Injectable({
  providedIn: 'root',
})
export class SupabaseService {
  
  // *** REEMPLAZA ESTOS VALORES CON TUS CREDENCIALES REALES ***
  private readonly supabaseUrl = 'https://tgwpfdlzresbkhpxcpcd.supabase.co'; 
  private readonly supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRnd3BmZGx6cmVzYmtocHhjcGNkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTcxMTUxOTgsImV4cCI6MjA3MjY5MTE5OH0.RIr393Qn6kDM2NDkOaCyf1c68b_81aX4zYc4b1t8HfQ'; 
  // *********************************************************

  public supabaseClient: SupabaseClient;

  // --- 2. SIGNALS DE ESTADO Y USUARIO ---
  public currentUser = signal<User | null>(null);
  public currentProfile = signal<Profile | null>(null); 
  public isLoading = signal(true); // Indica si la auth está cargando
  public anonEmail = 'anonimo@app.com'; // Email para usuarios anónimos o sin perfil

  // Observable que rastrea si la autenticación está lista (usado por servicios dependientes, como el chat)
  private authReadySubject = new BehaviorSubject<boolean>(false);
  public isAuthReady: Observable<boolean> = this.authReadySubject.asObservable();

  // --- 3. SIGNALS COMPUTADAS (Propiedades que resuelven los errores TS2571 y TS2551) ---
  public isAdmin = computed(() => this.currentProfile()?.user_role === 'admin');
  // currentUserId y currentUserEmail resuelven los errores en los componentes de juego
  public currentUserId = computed(() => this.currentUser()?.id || crypto.randomUUID());
  public currentUserEmail = computed(() => this.currentUser()?.email || this.anonEmail);
  
  // GETTER: Usado por el Guard para verificar el rol
  get isAdminRole(): boolean {
    return this.isAdmin();
  }

  // --- 4. CONSTRUCTOR Y LISTENER DE AUTH ---
  constructor() {
    this.supabaseClient = createClient(this.supabaseUrl, this.supabaseKey);

    // Monitorear el estado de autenticación
    this.supabaseClient.auth.onAuthStateChange(
      (event: AuthChangeEvent, session: any) => {
        const user = session?.user || null;
        this.currentUser.set(user);
        this.isLoading.set(false); // La carga inicial terminó
        this.authReadySubject.next(true); // Avisa a los servicios que pueden empezar a escuchar

        if (user) {
          // Si hay usuario, cargar su perfil para obtener el rol
          this.fetchUserProfile(user.id);
        } else {
          this.currentProfile.set(null); // Resetear perfil al cerrar sesión
        }
      }
    );
  }

  
  async fetchUserProfile(userId: string): Promise<void> {
    try {
      const { data, error } = await this.supabaseClient
        .from('profiles')
        .select('id, user_role, username')
        .eq('id', userId)
        .limit(1);

      if (error) {
        throw error;
      }
      
      const profile = data && data.length > 0 ? data[0] : null;

      if (profile) {
        this.currentProfile.set(profile as Profile);
      } else {
        // Asignar rol por defecto si no se encuentra perfil
        this.currentProfile.set({ id: userId, user_role: 'user', username: null });
      }

    } catch (error) {
      console.error('Error al cargar el perfil de usuario:', error);
      this.currentProfile.set(null);
    }
  }

 
  public getCurrentUser(): User | null {
    return this.currentUser();
  }

  // --- 6. LÓGICA DE JUEGOS Y RANKING ---

  /**
   * Guarda el resultado de un juego en la tabla de rankings.
   */
  async saveGameResult(result: Omit<GameResult, 'id' | 'created_at'>): Promise<boolean> {
    if (!this.currentUser()) {
        console.warn('Usuario no autenticado. No se guardará el puntaje.');
        return false;
    }
    
    // Aseguramos que la ID y el email sean los del usuario actual
    const finalResult: Omit<GameResult, 'id' | 'created_at'> = {
        ...result,
        user_id: this.currentUserId(),
        user_email: this.currentUserEmail(),
    };

    try {
      const { error } = await this.supabaseClient
        .from(RANKING_TABLE)
        .insert([finalResult]);
        
      if (error) throw error;
      return true;
    } catch (e) {
      console.error('Error al guardar el resultado del juego:', e);
      return false;
    }
  }

  /**
   * Obtiene el ranking de un juego específico.
   */
  async fetchRankingByGame(gameId: string, limit: number = 10): Promise<GameResult[] | null> {
    try {
      const { data, error } = await this.supabaseClient
        .from(RANKING_TABLE)
        .select('*')
        .eq('game', gameId) // Filtrar por el campo 'game'
        .order('score', { ascending: false })
        .limit(limit);

      if (error) throw error;
      return data as GameResult[];

    } catch (error) {
      console.error('Error fetching ranking:', error);
      return null; 
    }
  }

  
  async signOut() {
    await this.supabaseClient.auth.signOut();
  }
}
