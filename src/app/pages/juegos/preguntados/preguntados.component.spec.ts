import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router'; // <-- NUEVA IMPORTACIÓN
import { Question, TriviaService } from '../../../services/trivia.service';
import { SupabaseRankingService, GameResult } from '../../../services/supabase-ranking.service';

@Component({
  selector: 'app-preguntados',
  templateUrl: './preguntados.component.html',
  styleUrls: ['./preguntados.component.css']
})
export class PreguntadosComponent implements OnInit {

  readonly GAME_NAME = 'preguntados';
  questions: Question[] = [];
  currentQuestionIndex = 0;
  score = 0;
  isGameOver = false;
  isLoading = true;
  isSavingScore = false;
  currentQuestion: Question | undefined;
  selectedAnswer: string | null = null;
  isAnswerLocked = false;
  mostrarConfirmacionSalir = false;

  // Ranking
  gameRanking: GameResult[] = [];
  isLoadingRanking = false;

  constructor(
    private triviaService: TriviaService,
    public supabaseRankingService: SupabaseRankingService,
    private router: Router // <-- INYECCIÓN DEL ROUTER
  ) { }

  ngOnInit(): void {
    this.loadQuestions();
    this.loadGameRanking();
  }

  async loadQuestions(): Promise<void> {
    this.isLoading = true;
    this.isGameOver = false;
    this.currentQuestionIndex = 0;
    this.score = 0;

    try {
      this.questions = await this.triviaService.getQuestions();
      // Asegurar que la primera pregunta se asigne solo si hay preguntas
      if (this.questions && this.questions.length > 0) {
        this.currentQuestion = this.questions[0];
      } else {
        this.currentQuestion = undefined;
      }
      console.log('Preguntas cargadas. User ID:', this.supabaseRankingService.currentUserId());
    } catch (error) {
      console.error('Error al cargar preguntas:', error);
      this.currentQuestion = undefined;
    } finally {
      this.isLoading = false;
    }
  }

  async loadGameRanking(): Promise<void> {
    this.isLoadingRanking = true;
    try {
      const results = await this.supabaseRankingService.fetchRankingByGame(this.GAME_NAME, 10);
      this.gameRanking = results || [];
    } catch (error) {
      console.error('Error al cargar ranking:', error);
      this.gameRanking = [];
    } finally {
      this.isLoadingRanking = false;
    }
  }

  selectAnswer(answer: string): void {
    if (this.isAnswerLocked || this.isGameOver || !this.currentQuestion) return;

    this.selectedAnswer = answer;
    this.isAnswerLocked = true;

    setTimeout(() => {
      this.checkAnswer();
      this.goToNextQuestion();
    }, 1500);
  }

  checkAnswer(): void {
    if (this.selectedAnswer === this.currentQuestion?.correctAnswer) this.score++;
  }

  async goToNextQuestion(): Promise<void> {
    this.currentQuestionIndex++;
    this.selectedAnswer = null;
    this.isAnswerLocked = false;

    if (this.currentQuestionIndex < this.questions.length) {
      this.currentQuestion = this.questions[this.currentQuestionIndex];
    } else {
      this.isGameOver = true;
      this.currentQuestion = undefined; // Limpiar pregunta al finalizar
      this.isSavingScore = true;

      try {
        const userId = this.supabaseRankingService.currentUserId();
        const userEmail = this.supabaseRankingService.currentUserEmail();

        if (userId) {
          const scoreData: Omit<GameResult, 'id' | 'created_at'> = {
            user_id: userId,
            user_email: userEmail || 'anonymous@game.com',
            game: this.GAME_NAME,
            score: this.score
          };
          await this.supabaseRankingService.saveScore(scoreData);
          this.loadGameRanking();
        }
      } catch (error) {
        console.error('Error al guardar score:', error);
      } finally {
        this.isSavingScore = false;
      }
    }
  }

  restartGame(): void {
    this.loadQuestions();
    this.loadGameRanking();
    this.currentQuestionIndex = 0;
    this.score = 0;
    this.isGameOver = false;
    this.selectedAnswer = null;
    this.isAnswerLocked = false;
    this.currentQuestion = undefined;
  }

  mostrarConfirmacion(): void { this.mostrarConfirmacionSalir = true; }
  ocultarConfirmacion(): void { this.mostrarConfirmacionSalir = false; }
  
  // FUNCIÓN MODIFICADA PARA NAVEGAR A HOME
  confirmarSalida(): void {
    this.ocultarConfirmacion();
    this.router.navigate(['']); // <-- Navega a la ruta base de 'juegos' (Home)
  }

  formatUserDisplay(email: string | null): string {
    if (!email || email === 'anonymous@game.com') return 'Anónimo';
    return email.split('@')[0];
  }

  /**
   * Formatea la fecha de created_at para mostrar solo día y mes.
   */
  formatRankingDate(dateString: string | undefined): string {
    if (!dateString) return '';
    const date = new Date(dateString);
    // Formato de fecha legible con día y mes
    return date.toLocaleDateString('es-ES', { 
        day: '2-digit', 
        month: 'short' 
    });
  }
}