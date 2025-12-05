import { Component, inject } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { SupabaseSurveyService } from '../../../services/supabase-survey.service';

@Component({
  selector: 'app-encuesta',
  templateUrl: './encuesta.component.html',
  styleUrls: ['./encuesta.component.css']
})
export class EncuestaComponent {
  private fb = inject(FormBuilder);
  private surveyService = inject(SupabaseSurveyService);
  private router = inject(Router);

  surveyForm: FormGroup;
  isSubmitting = false;
  showExitModal = false;

  constructor() {
    this.surveyForm = this.fb.group({
      nombre_apellido: ['', Validators.required],
      edad: ['', [Validators.required, Validators.min(18), Validators.max(99)]],
      telefono: ['', [Validators.required, Validators.pattern(/^[0-9]{1,10}$/)]],
      p1_control: ['', Validators.required],
      p2_gusto: ['', Validators.required],
      p3_comentario: [''],
      // Nuevos campos
      recomendaria: ['', Validators.required],
      multijugador: [false],
      niveles_dificultad: [false],
      ranking_global: [false],
      logros: [false],
      mas_juegos: [false],
      satisfaccion: ['', Validators.required]
    });
  }

  get f() { return this.surveyForm.controls; }

  async onSubmit() {
    if (this.surveyForm.invalid || this.isSubmitting) {
      this.surveyForm.markAllAsTouched();
      return;
    }
    
    this.isSubmitting = true;
    const formAnswers = this.surveyForm.value;

    try {
      await this.surveyService.saveSurveyResponse(formAnswers);
      
      this.router.navigate(['/home']); 

    } catch (error) {
      console.error('Error capturado al enviar la encuesta:', error);
      
      let message = 'Ocurrió un error desconocido al enviar la encuesta.';
      if (error instanceof Error && error.message.includes('row-level security')) {
          message = 'Error de Permisos (RLS). Por favor, verifica tu sesión o la configuración de seguridad en Supabase.';
      } else if (error instanceof Error) {
          message = `Error al conectar: ${error.message}`;
      }
      
      this.isSubmitting = false; 
    }
  }

  goToHome(): void {
    this.showExitModal = true;
  }

  confirmExit(): void {
    this.showExitModal = false;
    this.router.navigate(['/home']);
  }

  cancelExit(): void {
    this.showExitModal = false;
  }
}
