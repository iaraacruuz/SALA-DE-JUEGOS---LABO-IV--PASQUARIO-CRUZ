import { Injectable, signal } from '@angular/core';
import { SupabaseClient, User } from '@supabase/supabase-js';
import { BehaviorSubject, Observable } from 'rxjs';
import { supabase } from './supabase-client';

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
  private supabase: SupabaseClient = supabase;
  private readonly TABLE_NAME = 'game_rankings'; 
  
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
    });
  }

  // Cierra la sesión del usuario
  async logout(): Promise<void> {
    try {
      await this.supabase.auth.signOut();
    } catch (error) {
      console.error('Error al cerrar sesión:', error);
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
      // Primero buscar si el usuario ya tiene un puntaje en este juego
      const { data: existingRecords, error: fetchError } = await this.supabase
        .from(this.TABLE_NAME)
        .select('id, score')
        .eq('user_id', currentId)
        .eq('game', result.game)
        .order('score', { ascending: false })
        .limit(1);

      if (fetchError) {
        console.error('--- ERROR AL BUSCAR REGISTRO EXISTENTE ---', fetchError);
      }

      // Si ya existe un registro y el nuevo puntaje es mejor, actualizarlo
      if (existingRecords && existingRecords.length > 0) {
        const existingRecord = existingRecords[0];
        
        // Solo actualizar si el nuevo puntaje es mejor (mayor)
        if (dataToSave.score > existingRecord.score) {
          const { data, error } = await this.supabase
            .from(this.TABLE_NAME)
            .update({ 
              score: dataToSave.score,
              created_at: new Date().toISOString()
            })
            .eq('id', existingRecord.id)
            .select()
            .single();
          
          if (error) {
            console.error('--- ERROR AL ACTUALIZAR RESULTADO ---', error);
            throw error;
          }
          
          console.log('Puntaje actualizado exitosamente (mejorado):', data);
          return data as GameResult;
        } else {
          console.log('Puntaje no mejorado, manteniendo el registro existente');
          return existingRecords[0] as GameResult;
        }
      }

      // Si no existe registro previo, insertar uno nuevo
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