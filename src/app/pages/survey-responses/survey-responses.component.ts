import { Component, OnInit, inject } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms'; 
import { SupabaseSurveyService } from '../../supabase-survey.service'; 

// 1. Interfaz que refleja TODOS los campos del formulario
interface SurveyResponse {
  user_id: string;
  created_at: string;
  answers: {
    nombre_apellido?: string;
    edad?: number;
    telefono?: string;
    p1_control?: string;
    p2_gusto?: string;
    p3_comentario?: string;
  };
}
@Component({
  selector: 'app-survey-responses',
  standalone: true,
  imports: [CommonModule, DatePipe, FormsModule],
  template: `
    <div class="page">
      <div class="container">
        <h1 class="title">📊 Dashboard de Encuestas</h1>
        <p class="subtitle">Visualización de respuestas recientes</p>

        <!-- Loader -->
        <div *ngIf="isLoading" class="loader-container">
          <div class="spinner"></div>
          <p>Cargando respuestas...</p>
        </div>

        <!-- Error -->
        <div *ngIf="!isLoading && errorMessage" class="error-card">
           {{ errorMessage }}
        </div>

        <!-- Vacío -->
        <div *ngIf="!isLoading && !errorMessage && responses.length === 0" class="empty">
           ¡No hay respuestas todavía!
        </div>

        <!-- GRID DE TARJETAS -->
        <div *ngIf="!isLoading && responses.length > 0" class="card-grid">
          <div *ngFor="let r of responses" class="card">
            <div class="card-header">
              <h3>{{ r.answers.nombre_apellido || 'Anónimo' }}</h3>
              <span class="date">{{ r.created_at | date:'dd/MM/yyyy h:mm a' }}</span>
            </div>

            <div class="card-body">
              <p><strong>Edad:</strong> {{ r.answers.edad || 'N/A' }}</p>
              <p><strong>Teléfono:</strong> {{ r.answers.telefono || '-' }}</p>
              <p><strong>P1 (Control):</strong> 
                <span class="chip blue">{{ r.answers.p1_control || 'No respondió' }}</span>
              </p>
              <p><strong>P2 (Gusto):</strong> 
                <span class="chip green">{{ r.answers.p2_gusto || 'No respondió' }}</span>
              </p>
              <p><strong>P3 (Comentario):</strong></p>
              <blockquote class="comment">
                {{ r.answers.p3_comentario || '—' }}
              </blockquote>
            </div>

            <div class="card-footer">
              <small>ID Usuario:</small>
              <code>{{ r.user_id }}</code>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    /* --- Layout general --- */
    .page {
      background: linear-gradient(135deg, #eef2ff, #e0e7ff, #f5f3ff);
      min-height: 100vh;
      font-family: 'Inter', sans-serif;
      padding: 2rem;
    }
    .container {
      max-width: 1200px;
      margin: 0 auto;
    }
    .title {
      font-size: 2.5rem;
      font-weight: 800;
      color: #1e1b4b;
      text-align: center;
      margin-bottom: 0.5rem;
    }
    .subtitle {
      color: #4f46e5;
      text-align: center;
      margin-bottom: 2rem;
      font-size: 1.2rem;
    }

    /* --- Loader --- */
    .loader-container {
      text-align: center;
      color: #4338ca;
      font-weight: 500;
    }
    .spinner {
      border: 4px solid #c7d2fe;
      border-top: 4px solid #4338ca;
      border-radius: 50%;
      width: 40px;
      height: 40px;
      margin: 0 auto 1rem;
      animation: spin 1s linear infinite;
    }
    @keyframes spin {
      to { transform: rotate(360deg); }
    }

    /* --- Error y vacío --- */
    .error-card {
      background: #fee2e2;
      border-left: 5px solid #b91c1c;
      color: #7f1d1d;
      padding: 1rem;
      border-radius: 0.5rem;
      margin: 1rem 0;
    }
    .empty {
      text-align: center;
      color: #6b7280;
      font-size: 1.2rem;
      margin-top: 3rem;
    }

    /* --- Grid de tarjetas --- */
    .card-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
      gap: 1.5rem;
    }

    /* --- Tarjeta individual --- */
    .card {
      background: rgba(255, 255, 255, 0.8);
      backdrop-filter: blur(8px);
      border-radius: 1rem;
      box-shadow: 0 10px 25px rgba(99, 102, 241, 0.15);
      padding: 1.5rem;
      transition: transform 0.3s ease, box-shadow 0.3s ease;
      border: 1px solid rgba(209, 213, 219, 0.3);
    }
    .card:hover {
      transform: translateY(-5px);
      box-shadow: 0 15px 35px rgba(79, 70, 229, 0.2);
    }

    .card-header {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      border-bottom: 1px solid #e5e7eb;
      margin-bottom: 0.75rem;
    }
    .card-header h3 {
      color: #1e3a8a;
      font-weight: 700;
      font-size: 1.1rem;
    }
    .date {
      font-size: 0.85rem;
      color: #6366f1;
    }

    .card-body p {
      margin: 0.25rem 0;
      color: #1f2937;
      font-size: 0.95rem;
    }
    .comment {
      background: #eef2ff;
      padding: 0.5rem 0.75rem;
      border-left: 4px solid #6366f1;
      border-radius: 0.5rem;
      color: #4338ca;
      font-style: italic;
      margin-top: 0.25rem;
    }

    .chip {
      padding: 0.2rem 0.6rem;
      border-radius: 9999px;
      font-size: 0.8rem;
      font-weight: 600;
    }
    .chip.blue {
      background-color: #dbeafe;
      color: #1e3a8a;
    }
    .chip.green {
      background-color: #dcfce7;
      color: #166534;
    }

    .card-footer {
      margin-top: 1rem;
      border-top: 1px solid #e5e7eb;
      padding-top: 0.5rem;
      font-size: 0.75rem;
      color: #6b7280;
    }
    code {
      background: #f3f4f6;
      border-radius: 0.25rem;
      padding: 0.2rem 0.4rem;
      font-family: monospace;
      color: #111827;
    }
  `]
})
export class SurveyResponsesComponent implements OnInit {
  private surveyService = inject(SupabaseSurveyService);
  responses: any[] = [];
  isLoading = true;
  errorMessage: string | null = null;

  async ngOnInit() {
    await this.loadResponses();
  }

  async loadResponses() {
    this.isLoading = true;
    try {
      const data = await this.surveyService.getAllSurveyResponses();
      this.responses = data.sort((a: any, b: any) => 
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
    } catch (e: any) {
      this.errorMessage = e.message;
    } finally {
      this.isLoading = false;
    }
  }
}
