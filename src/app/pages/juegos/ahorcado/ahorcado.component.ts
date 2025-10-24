import { ChangeDetectionStrategy, Component, signal, computed, inject, OnInit } from '@angular/core';
import { CommonModule, NgClass } from '@angular/common';
import { Router } from '@angular/router';
import { SupabaseService } from '../../../../app/supabase.service';
import { SupabaseRankingService, GameResult } from '../../../../app/supabase-ranking.service';

export interface RankingResult {
  user_id: string;
  user_email: string;
  total_score: number;
}

@Component({
  selector: 'app-ahorcado',
  standalone: true,
  imports: [CommonModule, NgClass],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './ahorcado.component.html',
  styleUrls: ['./ahorcado.component.css'],
})
export class AhorcadoComponent implements OnInit {
  private palabrasSecretas: string[] = [
    'ANGULAR', 'TYPESCRIPT', 'COMPONENTE', 'MODULO', 'STANDALONE', 'INYECCION', 'SEÑALES'
  ];

  private supabaseService = inject(SupabaseService);
  private supabaseRanking = inject(SupabaseRankingService);
  private router = inject(Router);

  palabraSecreta = signal<string>('');
  letrasAdivinadas = signal<Set<string>>(new Set());
  letrasErradas = signal<Set<string>>(new Set());
  intentosMaximos = 6;
  mensajeJuego = signal<string>('');
  private resultadoGuardado = false;
  mostrarConfirmacionSalir = signal(false);

  rankingTop3 = signal<RankingResult[]>([]);

  intentosFallidos = computed(() => this.letrasErradas().size);

  palabraActual = computed(() => {
    return this.palabraSecreta()
      .split('')
      .map(letra => this.letrasAdivinadas().has(letra) ? letra : '_')
      .join(' ');
  });

  juegoTerminado = computed(() => {
    const terminado = this.intentosFallidos() >= this.intentosMaximos ||
      this.palabraActual().replace(/ /g, '') === this.palabraSecreta();

    if (terminado && !this.resultadoGuardado) {
      Promise.resolve().then(() => this.guardarResultado());
    }
    return terminado;
  });

  haGanado = computed(() =>
    this.juegoTerminado() &&
    this.palabraActual().replace(/ /g, '') === this.palabraSecreta()
  );

  async ngOnInit(): Promise<void> {
    this.iniciarJuego();
    await this.cargarRanking();
  }

  iniciarJuego(): void {
    const palabra = this.palabrasSecretas[Math.floor(Math.random() * this.palabrasSecretas.length)];
    this.palabraSecreta.set(palabra);
    this.letrasAdivinadas.set(new Set());
    this.letrasErradas.set(new Set());
    this.mensajeJuego.set('');
    this.mostrarConfirmacionSalir.set(false);
    this.resultadoGuardado = false;
  }

  get abecedario(): string[] {
    return Array.from({ length: 26 }, (_, i) => String.fromCharCode(65 + i));
  }

  get letrasErradasDisplay(): string {
    return Array.from(this.letrasErradas()).join(', ');
  }

  esLetraUsada(letra: string): boolean {
    return this.letrasAdivinadas().has(letra) || this.letrasErradas().has(letra);
  }

  adivinarLetra(letra: string): void {
    if (this.juegoTerminado() || this.esLetraUsada(letra)) return;

    const letraUpper = letra.toUpperCase();

    if (this.palabraSecreta().includes(letraUpper)) {
      this.letrasAdivinadas.update(set => new Set(set).add(letraUpper));
      if (this.palabraActual().replace(/ /g, '') === this.palabraSecreta()) {
        this.mensajeJuego.set(`¡Felicidades! La palabra era: ${this.palabraSecreta()}`);
      }
    } else {
      this.letrasErradas.update(set => new Set(set).add(letraUpper));
      if (this.intentosFallidos() >= this.intentosMaximos) {
        this.mensajeJuego.set(`¡Juego terminado! La palabra era: ${this.palabraSecreta()}`);
      }
    }
  }

  private async guardarResultado(): Promise<void> {
    this.resultadoGuardado = true;
    try {
      const user = this.supabaseService.getCurrentUser();
      const result = {
        game: 'Ahorcado',
        score: this.haGanado() ? 1 : 0,
        user_id: user?.id || 'anonimo',
        user_email: user?.email || 'anonimo@juego.com',
      };

      await this.supabaseService.saveGameResult(result);
      await this.cargarRanking();
    } catch (error) {
      console.error('Error al guardar el resultado:', error);
      this.resultadoGuardado = false;
    }
  }

 private async cargarRanking(): Promise<void> {
  try {
    const data = await this.supabaseRanking.fetchRankingByGame('Ahorcado', 3);
    if (data) {
      const ranking: RankingResult[] = data.map(d => ({
        user_id: d.user_id,
        user_email: d.user_email,
        total_score: d.score
      }));
      // Forzamos actualización de la señal
      this.rankingTop3.set([...ranking]); 
      console.log('Ranking cargado:', this.rankingTop3());
    }
  } catch (error) {
    console.error('Error al cargar el ranking del ahorcado:', error);
  }
}

  mostrarConfirmacion(): void {
  if (!this.juegoTerminado()) {
    
    this.mostrarConfirmacionSalir.set(true);
  } else {
    
    this.iniciarJuego();
  }
}

  ocultarConfirmacion(): void {
    this.mostrarConfirmacionSalir.set(false);
  }

 confirmarSalida(): void {
  this.ocultarConfirmacion();
  // Cambiar la ruta a '/' para ir al home
  this.router.navigate(['/']);
}
}
