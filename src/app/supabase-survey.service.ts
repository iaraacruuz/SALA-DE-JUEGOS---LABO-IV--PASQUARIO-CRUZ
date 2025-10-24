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
  
  const dataToInsert = {
   user_id: userData.user.id,
   answers: answers 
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
        .select('user_id, created_at, answers'); 

    if (error) {
        console.error('Error al obtener todas las encuestas:', error);
        throw new Error(`DB Error: ${error.message}`);
    }

    
    return data || [];
 }
}
