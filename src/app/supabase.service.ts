import { Injectable, signal } from '@angular/core';
import { supabase } from './supabase-client'; 


interface GameResult {
  id: string; 
  game: string; 
  score: number; 
  user_id: string; 
  user_email: string; 
  created_at: string; 
}

@Injectable({
  providedIn: 'root',
})
export class SupabaseService {
  constructor() { }

  /**

   */
  async getTopTenScores(): Promise<GameResult[]> {
    console.log('Intentando cargar Top 10 del ranking...');
    
    // samos 'scores' como el nombre de tu tabla de ranking
    const { data, error } = await supabase
      .from('scores')
      .select(`
        id,
        game,
        score,
        created_at,
        user_id,
        user_email
      `)
      .order('score', { ascending: false }) 
      .limit(10); 

    if (error) {
      console.error('Error al obtener el ranking de Supabase:', error);

      return []; 
    }

    console.log('Ranking cargado exitosamente:', data);
    return data as GameResult[];
  }
}
