import { ChangeDetectionStrategy, Component, OnInit, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common'; 
import { Router, RouterLink } from '@angular/router'; 
import { SupabaseRankingService, GameResult } from '../../../services/supabase-ranking.service'; 

interface Operation {
  label: string;
  apply: (n: number) => number;
  isValid: (current: number) => boolean;
}

@Component({
  selector: 'app-calculadora-rapida',
  templateUrl: './calculadora-rapida.component.html', 
  styleUrls: ['./calculadora-rapida.component.css'],
})
export class CalculadoraRapidaComponent implements OnInit {
  
  public rankingService = inject(SupabaseRankingService); 
  private router = inject(Router); 
  
  currentNumber = signal<number>(0);
  targetNumber = signal<number>(0);
  moves = signal<number>(0);
  gameStatus = signal<'playing' | 'win' | 'score_saved'>('playing');

  ranking = signal<GameResult[]>([]);
  isLoadingRanking = signal<boolean>(false); 

  isGameOver = computed(() => this.gameStatus() === 'win' || this.gameStatus() === 'score_saved');
  
  message = computed(() => {
    if (this.gameStatus() === 'win') {
      return `¡Objetivo alcanzado en ${this.moves()} movimientos! Guardando puntuación...`;
    }
    if (this.gameStatus() === 'score_saved') {
      return `¡Puntuación guardada! Lograste ${this.moves()} movimientos.`;
    }
    return 'Aplica operaciones para alcanzar el número objetivo.';
  });

  operations: Operation[] = [
    { label: '+1', apply: (n) => n + 1, isValid: () => true },
    { label: '+5', apply: (n) => n + 5, isValid: () => true },
    { label: 'x2', apply: (n) => n * 2, isValid: () => true },
    { label: '-3', apply: (n) => n - 3, 
      isValid: (current) => current - 3 >= 0 
    },
  ];

  ngOnInit(): void {
    this.startNewGame();
    this.cargarRankingEspecifico();
  }

  startNewGame(): void {
    this.currentNumber.set(0);
    this.moves.set(0);
    this.gameStatus.set('playing');
    
    const newTarget = Math.floor(Math.random() * (50 - 20 + 1)) + 20;
    this.targetNumber.set(newTarget);
  }

  applyOperation(op: Operation): void {
    if (this.isGameOver() || !op.isValid(this.currentNumber())) return;

    this.currentNumber.update(n => op.apply(n));
    this.moves.update(m => m + 1);

    if (this.currentNumber() === this.targetNumber()) {
      this.gameStatus.set('win');
      this.guardarPuntuacionSupabase();
    }
  }

  async cargarRankingEspecifico(): Promise<void> {
    this.isLoadingRanking.set(true);

    const allResults = await this.rankingService.fetchTopRanking(50); 

    if (allResults) {
      const filteredRanking = allResults
        .filter(result => result.game === 'Calculadora Rápida')
        .sort((a, b) => {
          if (a.score !== b.score) {
            return a.score - b.score;
          }
          return new Date(b.created_at!).getTime() - new Date(a.created_at!).getTime(); 
        })
        .slice(0, 3);
      
      this.ranking.set(filteredRanking);
    } else {
      this.ranking.set([]);
    }
    this.isLoadingRanking.set(false);
  }

  async guardarPuntuacionSupabase(): Promise<void> {
    const currentUserId = this.rankingService.currentUserId(); 
    const currentUserEmail = this.rankingService.currentUserEmail();
    
    if (!currentUserId || this.gameStatus() !== 'win') return;

    const result: Omit<GameResult, 'id' | 'created_at'> = {
      user_id: currentUserId,
      user_email: currentUserEmail || this.rankingService.anonEmail, 
      game: 'Calculadora Rápida',
      score: this.moves(),
    };

    const saved = await this.rankingService.saveScore(result);
    
    if (saved) {
      this.gameStatus.set('score_saved');
      this.cargarRankingEspecifico();
    } else {
      console.error("Fallo al guardar la puntuación. Revisa la consola para más detalles.");
      this.gameStatus.set('win'); 
    }
  }

  get userIdDisplay(): string {
    const id = this.rankingService.currentUserId();
    if (!id) return 'Cargando...';
    return id.slice(0, 8) + '...';
  }

  formatRankingDate(dateString: string | undefined): string {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('es-ES', { 
      day: '2-digit', 
      month: 'short' 
    });
  }

  getScoreDescription(score: number): string {
    return score === 1 ? `${score} Mov.` : `${score} Mov.`;
  }

  showExitModal: boolean = false;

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