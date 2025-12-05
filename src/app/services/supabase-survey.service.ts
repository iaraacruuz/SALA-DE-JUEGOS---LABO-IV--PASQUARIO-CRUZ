// supabase-survey.service.ts

import { Injectable, inject } from '@angular/core';
import { SupabaseService } from './supabase.service'; 
import { SupabaseClient } from '@supabase/supabase-js';

@Injectable({
 providedIn: 'root',
})
export class SupabaseSurveyService {
 private supabaseService = inject(SupabaseService);
 private supabase: SupabaseClient;

 constructor() {
  
  this.supabase = this.supabaseService.supabaseClient; 
 }
 
 async saveSurveyResponse(answers: any): Promise<void> {

  const { data: userData, error: authError } = await this.supabase.auth.getUser();

  if (authError || !userData.user) {
   throw new Error("No se pudo obtener la sesión del usuario. Por favor, inicia sesión.");
  }
  
  // Separar nombre y apellido del campo nombre_apellido
  const nombreCompleto = answers.nombre_apellido || '';
  const partes = nombreCompleto.trim().split(' ');
  const nombre = partes[0] || '';
  const apellido = partes.slice(1).join(' ') || '';
  
  const dataToInsert = {
   user_id: userData.user.id,
   user_email: userData.user.email || 'unknown@email.com',
   nombre: nombre,
   apellido: apellido,
   edad: parseInt(answers.edad) || 0,
   telefono: answers.telefono || '',
   recomendaria: answers.recomendaria || null,
   satisfaccion: answers.satisfaccion || null,
   multijugador: answers.multijugador || false,
   niveles_dificultad: answers.niveles_dificultad || false,
   ranking_global: answers.ranking_global || false,
   logros: answers.logros || false,
   mas_juegos: answers.mas_juegos || false,
   comentarios: answers.p3_comentario || ''
  };

  const { error: dbError } = await this.supabase
   .from('survey_responses') 
   .insert([dataToInsert]); 

  if (dbError) {
   console.error('Error al guardar la encuesta en Supabase:', dbError);
   throw new Error(`Error de base de datos: ${dbError.message}`);
  }
 }

 async getAllSurveyResponses(): Promise<any[]> {
    
    const { data, error } = await this.supabase
        .from('survey_responses')
        .select('*')
        .order('created_at', { ascending: false }); 

    if (error) {
        console.error('Error al obtener todas las encuestas:', error);
        throw new Error(`DB Error: ${error.message}`);
    }

    console.log('[DEBUG] Respuestas de encuesta obtenidas:', data?.length || 0);
    return data || [];
 }
}
