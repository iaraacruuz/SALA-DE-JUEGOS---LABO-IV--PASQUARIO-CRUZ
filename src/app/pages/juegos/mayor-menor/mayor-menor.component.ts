import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule, NgClass } from '@angular/common';
import { RouterLink } from '@angular/router'; 
// CLAVE: Importamos el servicio que SÍ usas en los otros juegos
import { SupabaseRankingService, GameResult } from '../../../../app/supabase-ranking.service';

interface Card {
 value: number;
 suit: string;
 color: 'red' | 'black';
}

@Component({
 selector: 'app-mayor-menor',
 standalone: true,
 imports: [CommonModule, NgClass, RouterLink], 
 templateUrl: './mayor-menor.component.html',
 styleUrls: ['./mayor-menor.component.css']
})
export class MayorMenorComponent implements OnInit {

 // Inyectar SupabaseRankingService
 public rankingService = inject(SupabaseRankingService);

 // Estas señales públicas YA devuelven el valor anónimo si es necesario, ¡sin el error!
 public userId = this.rankingService.currentUserId; 
 public userEmail = this.rankingService.currentUserEmail;
 public isRankingLoading = this.rankingService.isLoading;

 public score = signal(0);
 public currentCard: Card = this.generateRandomCard();
 public nextCard: Card | null = null;
 public gameRanking = signal<GameResult[]>([]);
 public isGameOver = signal(false);
 public isProcessingGuess = signal(false);
 public guessResult: 'correct' | 'incorrect' | null = null;
 public readonly GAME_NAME = 'MayorMenor'; // Identificador del juego

 ngOnInit(): void {
  this.fetchRanking();
 }

 getCardValueDisplay(value: number): string {
  switch(value) {
   case 1: return 'A';
   case 11: return 'J';
   case 12: return 'Q';
   case 13: return 'K';
   default: return value.toString();
  }
 }

 generateRandomCard(): Card {
  const values = [1,2,3,4,5,6,7,8,9,10,11,12,13];
  const suits = ['♥','♦','♣','♠'];
  const value = values[Math.floor(Math.random()*values.length)];
  const suit = suits[Math.floor(Math.random()*suits.length)];
  const color = (suit === '♥' || suit === '♦') ? 'red' : 'black';
  return { value, suit, color };
 }

 async handleGuess(isHigherGuess: boolean) {
  if (this.isProcessingGuess() || this.isGameOver()) return;

  this.isProcessingGuess.set(true);
  this.nextCard = this.generateRandomCard();
  
  const isNextCardHigher = this.nextCard!.value > this.currentCard.value;
  const isNextCardLower = this.nextCard!.value < this.currentCard.value;
  
  let isCorrect: boolean;

  if (this.nextCard!.value === this.currentCard.value) {
    isCorrect = false; 
  } else {
    isCorrect = (isHigherGuess && isNextCardHigher) || (!isHigherGuess && isNextCardLower);
  }

  this.guessResult = isCorrect ? 'correct' : 'incorrect';

  await new Promise(resolve => setTimeout(resolve, 1500));

  if (isCorrect) {
   this.score.update(s => s + 1);
   
   this.currentCard = this.nextCard!;
   this.nextCard = null;
   this.guessResult = null;
   this.isProcessingGuess.set(false);
  } else {
   this.isGameOver.set(true);
   this.isProcessingGuess.set(false);
   
   const newResult: Omit<GameResult, 'id' | 'created_at'> = {
    // CLAVE CORREGIDA: Usamos las signals públicas, que ya contienen el ID (anónimo o no)
    user_id: this.userId()!,
    user_email: this.userEmail()!,
    game: this.GAME_NAME,
    score: this.score()
   };
   
   await this.saveGameResult(newResult);
   this.fetchRanking(); // Actualizar el ranking
  }
 }

 restartGame() {
  this.score.set(0);
  this.currentCard = this.generateRandomCard();
  this.nextCard = null;
  this.isGameOver.set(false);
  this.isProcessingGuess.set(false);
  this.guessResult = null;
  this.fetchRanking(); 
 }

 async saveGameResult(newResult: Omit<GameResult, 'id' | 'created_at'>) {
  await this.rankingService.saveScore(newResult); 
 }

 async fetchRanking() {
  this.isRankingLoading.set(true);
  
  // Utilizamos fetchTopRanking (como en Calculadora Rápida)
  const allResults = await this.rankingService.fetchTopRanking(50); 
  
  if (allResults) {
   const filteredAndSortedRanking = allResults
    .filter(result => result.game === this.GAME_NAME)
    .sort((a, b) => {
     if (a.score !== b.score) {
      return b.score - a.score; // Mayor puntaje primero
     }
     return new Date(b.created_at!).getTime() - new Date(a.created_at!).getTime(); 
    })
    .slice(0, 10); 
   
   this.gameRanking.set(filteredAndSortedRanking);
  } else {
   this.gameRanking.set([]);
  }
  this.isRankingLoading.set(false);
 }


 formatUserDisplay(email: string | null): string {
  if (!email || email === this.rankingService.anonEmail) return 'Anónimo';
  return email.split('@')[0];
 }

 formatRankingDate(dateString: string | undefined): string {
  if (!dateString) return '';
  const date = new Date(dateString);
  return date.toLocaleDateString('es-ES', { 
    day: '2-digit', 
    month: 'short',
    hour: '2-digit',
    minute: '2-digit'
  });
 }
}