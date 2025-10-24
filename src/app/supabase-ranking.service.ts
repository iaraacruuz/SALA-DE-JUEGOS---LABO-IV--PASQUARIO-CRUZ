import { Injectable, signal } from '@angular/core';
import { createClient, SupabaseClient, User } from '@supabase/supabase-js';
import { BehaviorSubject, Observable } from 'rxjs'; 

export interface GameResult {
  id: string; 
  created_at: string; 
  user_id: string;
  user_email: string;
  game: string; 
  score: number;
}

@Injectable({
  providedIn: 'root'
})
export class SupabaseRankingService {
  private supabase: SupabaseClient;

  private readonly SUPABASE_URL = "https://tgwpfdlzresbkhpxcpcd.supabase.co"; 
  private readonly SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRnd3BmZGx6cmVzYmtocHhjcGNkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTcxMTUxOTgsImV4cCI6MjA3MjY5MTE5OH0.RIr393Qn6kDM2NDkOaCyf1c68b_81aX4zYc4b1t8HfQ"; 
  private readonly TABLE_NAME = 'scores'; 
  
  public isLoading = signal(false);

  private authReadySubject = new BehaviorSubject<boolean>(false);
  public isAuthReady: Observable<boolean> = this.authReadySubject.asObservable();

  private currentAnonId = signal<string>(`anon-${Math.random().toString(36).substring(2, 9)}`); 
  private readonly ANON_EMAIL = 'anonymous@game.com'; 

  public get anonEmail(): string {
      return this.ANON_EMAIL;
  }

  private _currentUserId = signal<string | null>(null);
  private _currentUserEmail = signal<string | null>(null);

  public currentUserId = this._currentUserId; 
  public currentUserEmail = this._currentUserEmail; 

  public get supabaseClient(): SupabaseClient {
    return this.supabase;
  }

  constructor() {
    console.log('Inicializando cliente Supabase...');
    this.supabase = createClient(this.SUPABASE_URL, this.SUPABASE_ANON_KEY);
    
    this.supabase.auth.onAuthStateChange((event, session) => {
      const user: User | null = session?.user ?? null;
      
      this.authReadySubject.next(true); 

      if (user) {
        this._currentUserId.set(user.id);
        this._currentUserEmail.set(user.email || 'authenticated_user');
      } else {
        this._currentUserId.set(this.currentAnonId());
        this._currentUserEmail.set(this.ANON_EMAIL); 
      }
      console.log(`[AUTH] User ID set to: ${this._currentUserId()}`);
      console.log(`[AUTH] User Email set to: ${this._currentUserEmail()}`);
    });
  }

  async logout(): Promise<void> {
    console.log('[AUTH] Intentando cerrar sesión...');
    try {
      await this.supabase.auth.signOut();
      console.log('[AUTH] Sesión cerrada con éxito.');
    } catch (error) {
      console.error('[AUTH] Error al cerrar sesión:', error);
      throw error;
    }
  }
  
  async fetchTopRanking(limit: number = 10): Promise<GameResult[] | null> {
    this.isLoading.set(true);
    try {
      const { data, error } = await this.supabase
        .from(this.TABLE_NAME)
        .select('id, user_id, user_email, game, score, created_at') 
        .order('created_at', { ascending: false }) 
        .limit(limit);

      if (error) {
        console.error('--- ERROR DE LECTURA DE RANKING (fetchTopRanking) ---', error);
        throw error;
      }
      
      return data as GameResult[]; 

    } catch (error) {
      console.error('Error CATCH final al obtener el ranking:', error);
      return null;
    } finally {
      this.isLoading.set(false);
    }
  }

  async fetchRankingByGame(gameName: string, limit: number = 10): Promise<GameResult[] | null> {
    this.isLoading.set(true);
    try {
      const { data, error } = await this.supabase
        .from(this.TABLE_NAME)
        .select('id, user_id, user_email, game, score, created_at') 
        .eq('game', gameName) 
        .order('score', { ascending: false }) 
        .limit(limit);
    
      if (error) {
        console.error(`--- ERROR DE LECTURA DE RANKING para ${gameName} ---`, error);
        throw error;
      }
      
      return data as GameResult[]; 
    
    } catch (error) {
      console.error('Error CATCH final al obtener el ranking por juego:', error);
      return null;
    } finally {
      this.isLoading.set(false);
    }
  }


  async saveScore(result: Omit<GameResult, 'id' | 'created_at'>): Promise<GameResult | null> {
    return this.saveGameResult(result);
  }

  async saveGameResult(result: Omit<GameResult, 'id' | 'created_at'>): Promise<GameResult | null> {
    this.isLoading.set(true);
    
    const currentId = this._currentUserId() || this.currentAnonId();
    const currentEmail = this._currentUserEmail() || this.ANON_EMAIL;

    const dataToSave = {
      ...result,
      user_id: currentId,
      user_email: currentEmail
    };

    console.log('[DEBUG] Intentando guardar resultado con ID:', dataToSave.user_id, 'Email:', dataToSave.user_email);

    try {
      const { data, error } = await this.supabase
        .from(this.TABLE_NAME)
        .insert([dataToSave]) 
        .select()
        .single();
      
      if (error) {
        console.error('--- ERROR DE ESCRITURA DE RESULTADO (saveGameResult) ---', error);
        throw error;
      }
      
      console.log('Resultado del juego guardado exitosamente:', data);
      return data as GameResult;

    } catch (error) {
      console.error('Error CATCH final al guardar el resultado:', error);
      return null;
    } finally {
      this.isLoading.set(false);
    }
  }
}