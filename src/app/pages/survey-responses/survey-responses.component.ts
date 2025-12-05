import { Component, OnInit, inject } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms'; 
import { Router } from '@angular/router';
import { SupabaseSurveyService } from '../../services/supabase-survey.service';
import { ConfirmationModalComponent } from '../../shared/confirmation-modal/confirmation-modal.component'; 

// Interfaz que refleja la estructura de survey_responses en Supabase
interface SurveyResponse {
  id: number;
  user_id: string;
  user_email: string;
  created_at: string;
  nombre: string;
  apellido: string;
  edad: number;
  telefono: string;
  recomendaria: string | null;
  satisfaccion: string | null;
  multijugador: boolean;
  niveles_dificultad: boolean;
  ranking_global: boolean;
  logros: boolean;
  mas_juegos: boolean;
  comentarios: string | null;
}
@Component({
  selector: 'app-survey-responses',
  standalone: true,
  imports: [CommonModule, DatePipe, FormsModule, ConfirmationModalComponent],
  template: `
    <div class="page">
      
      <!-- Modal de Confirmación -->
      <app-confirmation-modal
        [isVisible]="showExitModal"
        [title]="'¿Volver al inicio?'"
        [message]="'¿Estás seguro que querés salir del dashboard?'"
        [confirmText]="'Sí, volver'"
        [cancelText]="'Cancelar'"
        (confirm)="confirmExit()"
        (cancel)="cancelExit()">
      </app-confirmation-modal>

      <div class="container">
        <div class="header-section">
          <h1 class="title">📊 Dashboard de Encuestas</h1>
          <p class="subtitle">Visualización de respuestas recientes</p>
          <button (click)="requestExit()" class="btn-volver">
            ← Volver al Inicio
          </button>
        </div>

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
              <h3>{{ r.nombre }} {{ r.apellido }}</h3>
              <span class="date">{{ r.created_at | date:'dd/MM/yyyy h:mm a' }}</span>
            </div>

            <div class="card-body">
              <p><strong>📧 Email:</strong> {{ r.user_email }}</p>
              <p><strong>🎂 Edad:</strong> {{ r.edad }} años</p>
              <p><strong>📱 Teléfono:</strong> {{ r.telefono }}</p>
              
              <hr style="margin: 1rem 0; border: 1px solid #e5e7eb;">
              
              <p><strong>💡 ¿Recomendaría?</strong> 
                <span [ngClass]="r.recomendaria === 'Sí' ? 'chip green' : 'chip blue'">
                  {{ r.recomendaria || 'No respondió' }}
                </span>
              </p>
              
              <p><strong>⭐ Satisfacción:</strong> 
                <span class="chip purple">{{ r.satisfaccion || 'No respondió' }}</span>
              </p>
              
              <p><strong>🎮 Funcionalidades deseadas:</strong></p>
              <div class="features">
                <span *ngIf="r.multijugador" class="badge">Multijugador</span>
                <span *ngIf="r.niveles_dificultad" class="badge">Niveles de Dificultad</span>
                <span *ngIf="r.ranking_global" class="badge">Ranking Global</span>
                <span *ngIf="r.logros" class="badge">Logros</span>
                <span *ngIf="r.mas_juegos" class="badge">Más Juegos</span>
                <span *ngIf="!r.multijugador && !r.niveles_dificultad && !r.ranking_global && !r.logros && !r.mas_juegos" class="no-features">
                  Ninguna seleccionada
                </span>
              </div>
              
              <p *ngIf="r.comentarios"><strong>💬 Comentarios:</strong></p>
              <blockquote *ngIf="r.comentarios" class="comment">
                {{ r.comentarios }}
              </blockquote>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    /* --- Layout general --- */
    .page {
      background: linear-gradient(135deg, #d4fc79, #96e6a1);
      min-height: 100vh;
      font-family: 'Inter', sans-serif;
      padding: 2rem;
    }
    .container {
      max-width: 1200px;
      margin: 0 auto;
    }
    .header-section {
      text-align: center;
      margin-bottom: 2rem;
    }
    .title {
      font-size: 2.5rem;
      font-weight: 800;
      background: linear-gradient(135deg, #2d5016, #45a85a);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      background-clip: text;
      margin-bottom: 0.5rem;
    }
    .subtitle {
      color: #2d5016;
      margin-bottom: 1.5rem;
      font-size: 1.2rem;
    }
    .btn-volver {
      display: inline-flex;
      align-items: center;
      padding: 12px 25px;
      background: white;
      color: #45a85a;
      border: 2px solid #96e6a1;
      border-radius: 50px;
      font-size: 1em;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.3s ease;
      box-shadow: 0 4px 10px rgba(88, 204, 113, 0.2);
    }
    .btn-volver:hover {
      background: #f0fdf4;
      border-color: #58cc71;
      transform: translateY(-2px);
      box-shadow: 0 6px 15px rgba(88, 204, 113, 0.3);
    }

    /* --- Loader --- */
    .loader-container {
      text-align: center;
      color: #2d5016;
      font-weight: 500;
    }
    .spinner {
      border: 4px solid #d4fc79;
      border-top: 4px solid #45a85a;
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
      display: inline-block;
    }
    .chip.blue {
      background-color: #dbeafe;
      color: #1e40af;
    }
    .chip.green {
      background-color: #dcfce7;
      color: #166534;
    }
    .chip.purple {
      background-color: #f3e8ff;
      color: #6b21a8;
    }
    
    .features {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem;
      margin-top: 0.5rem;
    }
    .badge {
      background: linear-gradient(135deg, #58cc71, #45a85a);
      color: white;
      padding: 0.3rem 0.7rem;
      border-radius: 1rem;
      font-size: 0.75rem;
      font-weight: 600;
    }
    .no-features {
      color: #9ca3af;
      font-style: italic;
      font-size: 0.85rem;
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
  private router = inject(Router);
  
  responses: any[] = [];
  isLoading = true;
  errorMessage: string | null = null;
  showExitModal = false;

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

  requestExit(): void {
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
