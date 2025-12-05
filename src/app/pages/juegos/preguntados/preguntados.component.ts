import { Component, OnInit, signal, WritableSignal } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { CountriesService, Question } from '../../../services/countries.service';
import { SupabaseRankingService, GameResult } from '../../../services/supabase-ranking.service';
import { ConfirmationModalComponent } from '../../../shared/confirmation-modal/confirmation-modal.component';

@Component({
  selector: 'app-preguntados',
  templateUrl: './preguntados.component.html',
  styleUrls: ['./preguntados.component.css']
})
export class PreguntadosComponent implements OnInit {
  
  readonly GAME_NAME = 'Preguntados';
  
  questions: WritableSignal<Question[]> = signal([]);
  currentQuestionIndex: WritableSignal<number> = signal(0);
  score: WritableSignal<number> = signal(0);
  isGameOver: WritableSignal<boolean> = signal(false);
  isLoading: WritableSignal<boolean> = signal(true);
  selectedAnswer: WritableSignal<string | null> = signal(null);
  isAnswerLocked: WritableSignal<boolean> = signal(false);
  showResult: WritableSignal<boolean> = signal(false);
  isCorrect: WritableSignal<boolean> = signal(false);
  showExitModal: WritableSignal<boolean> = signal(false);
  
  gameRanking: WritableSignal<GameResult[]> = signal([]);
  isLoadingRanking: WritableSignal<boolean> = signal(false);
  constructor(
    private countriesService: CountriesService,
    public rankingService: SupabaseRankingService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadQuestions();
    this.loadGameRanking();
  }

  async loadQuestions(): Promise<void> {
    this.isLoading.set(true);
    try {
      this.countriesService.generateQuestions(10).subscribe({
        next: (questions) => {
          this.questions.set(questions);
          this.isLoading.set(false);
        },
        error: (error) => {
          console.error('Error al cargar preguntas:', error);
          this.questions.set([]);
          this.isLoading.set(false);
        }
      });
    } catch (error) {
      console.error('Error al cargar preguntas:', error);
      this.questions.set([]);
      this.isLoading.set(false);
    }
  }

  async loadGameRanking(): Promise<void> {
    this.isLoadingRanking.set(true);
    try {
      const results = await this.rankingService.fetchRankingByGame(this.GAME_NAME, 10);
      this.gameRanking.set(results || []);
    } catch (error) {
      console.error('Error al cargar ranking:', error);
      this.gameRanking.set([]);
    } finally {
      this.isLoadingRanking.set(false);
    }
  }

  getCurrentQuestion(): Question | undefined {
    return this.questions()[this.currentQuestionIndex()];
  }

  selectAnswer(countryName: string): void {
    if (this.isAnswerLocked() || this.isGameOver()) return;

    this.selectedAnswer.set(countryName);
    this.isAnswerLocked.set(true);

    const currentQuestion = this.getCurrentQuestion();
    if (currentQuestion) {
      const correct = countryName === currentQuestion.correctCountry.name;
      this.isCorrect.set(correct);
      this.showResult.set(true);

      if (correct) {
        this.score.update(s => s + 1);
      }

      setTimeout(() => {
        this.goToNextQuestion();
      }, 2000);
    }
  }

  async goToNextQuestion(): Promise<void> {
    this.currentQuestionIndex.update(i => i + 1);
    this.selectedAnswer.set(null);
    this.isAnswerLocked.set(false);
    this.showResult.set(false);

    if (this.currentQuestionIndex() >= this.questions().length) {
      await this.endGame();
    }
  }

  async endGame(): Promise<void> {
    this.isGameOver.set(true);

    try {
      const userId = this.rankingService.currentUserId();
      const userEmail = this.rankingService.currentUserEmail();

      if (userId) {
        const scoreData: Omit<GameResult, 'id' | 'created_at'> = {
          user_id: userId,
          user_email: userEmail || 'anonymous@game.com',
          game: this.GAME_NAME,
          score: this.score()
        };
        await this.rankingService.saveScore(scoreData);
        await this.loadGameRanking();
      }
    } catch (error) {
      console.error('Error al guardar puntaje:', error);
    }
  }

  async restartGame(): Promise<void> {
    this.currentQuestionIndex.set(0);
    this.score.set(0);
    this.isGameOver.set(false);
    this.selectedAnswer.set(null);
    this.isAnswerLocked.set(false);
    this.showResult.set(false);
    await this.loadQuestions();
    await this.loadGameRanking();
  }

  goToHome(): void {
    this.showExitModal.set(true);
  }

  confirmExit(): void {
    this.showExitModal.set(false);
    this.router.navigate(['/home']);
  }

  cancelExit(): void {
    this.showExitModal.set(false);
  }

  formatUserDisplay(email: string | null): string {
    if (!email || email === 'anonymous@game.com') return 'Anónimo';
    return email.split('@')[0];
  }

  formatRankingDate(dateString: string | undefined): string {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('es-ES', { 
      day: '2-digit', 
      month: 'short',
      year: 'numeric'
    });
  }
}
