import { ChangeDetectionStrategy, Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule, NgClass } from '@angular/common'; 

// --- Firebase/Firestore Imports ---
import { initializeApp } from '@firebase/app';
import { getAuth, signInWithCustomToken, signInAnonymously, Auth, User } from '@firebase/auth';
import { getFirestore, Firestore, collection, query, limit, onSnapshot, orderBy, serverTimestamp, addDoc, CollectionReference, Timestamp } from '@firebase/firestore';

// --- Variables Globales del Entorno (necesarias para la autenticación en Canvas) ---
declare const __app_id: string;
declare const __firebase_config: string;
declare const __initial_auth_token: string;

// Definición de la estructura de una carta
interface Card {
  value: number;
  suit: 'H' | 'D' | 'C' | 'S'; // Hearts, Diamonds, Clubs, Spades (Corazones, Diamantes, Tréboles, Picas)
  display: string; // K, Q, J, 10...
}

// Definición de la estructura de un registro de ranking
interface RankingEntry {
  userId: string;
  maxScore: number;
  timestamp: Timestamp;
}

@Component({
  selector: 'app-root', 
  standalone: true,
  imports: [CommonModule, NgClass], 
  changeDetection: ChangeDetectionStrategy.OnPush,

  // --- PLANTILLA HTML INLINE ---
  template: `
    <script src="https://cdn.tailwindcss.com"></script>
    <div class="min-h-screen bg-gray-900 p-4 md:p-8 flex flex-col items-center justify-center font-['Inter']">
      
      <div class="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        <!-- Columna Principal del Juego -->
        <div class="lg:col-span-2 bg-white p-6 rounded-xl shadow-2xl border-t-4 border-indigo-600">
          <h1 class="text-3xl font-extrabold text-indigo-700 mb-2 text-center">Mayor o Menor</h1>
          <p class="text-sm text-gray-500 mb-6 text-center">Acierta la secuencia. ID: <span class="font-mono text-xs">{{ userIdDisplay }}</span></p>

          <!-- Marcador y Mensajes -->
          <div class="flex justify-between items-center mb-6 p-4 bg-gray-100 rounded-lg shadow-inner">
            <div class="text-gray-600 font-semibold text-xl">
              Puntuación: <span class="text-indigo-600 text-3xl font-mono">{{ score() }}</span>
            </div>
            
            @if (predictionResult()) {
              <div class="text-lg font-bold p-2 rounded"
                   [ngClass]="{
                      'bg-green-100 text-green-700': predictionResult() === 'correcta',
                      'bg-red-100 text-red-700': predictionResult() === 'incorrecta'
                    }"
              >
                ¡Predicción {{ predictionResult() | uppercase }}!
              </div>
            }
          </div>

          <!-- Zona de Cartas -->
          <div class="flex justify-center space-x-8 mb-8">
            
            <!-- Carta Actual -->
            <div class="flex flex-col items-center">
              <h2 class="text-lg font-bold text-gray-700 mb-2">Carta Actual</h2>
              <div *ngIf="currentCard(); else noCard" class="card-base shadow-xl border-4 border-indigo-300">
                <span class="text-5xl font-extrabold absolute top-4 left-4" 
                      [ngClass]="{'text-red-600': isRed(currentCard()!.suit), 'text-gray-900': !isRed(currentCard()!.suit)}">
                  {{ currentCard()!.display }}
                </span>
                <span class="text-6xl absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2" 
                      [ngClass]="{'text-red-600': isRed(currentCard()!.suit), 'text-gray-900': !isRed(currentCard()!.suit)}">
                  {{ getSuitSymbol(currentCard()!.suit) }}
                </span>
                <span class="text-5xl font-extrabold absolute bottom-4 right-4 transform rotate-180" 
                      [ngClass]="{'text-red-600': isRed(currentCard()!.suit), 'text-gray-900': !isRed(currentCard()!.suit)}">
                  {{ currentCard()!.display }}
                </span>
              </div>
            </div>

            <!-- Flecha de Predicción -->
            <div class="flex items-center">
              <svg *ngIf="gameActive() && nextCard()" xmlns="http://www.w3.org/2000/svg" class="h-10 w-10 text-indigo-500 animate-pulse" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3" />
              </svg>
            </div>

            <!-- Siguiente Carta (Oculta o Revelada) -->
            <div class="flex flex-col items-center">
              <h2 class="text-lg font-bold text-gray-700 mb-2">Siguiente Carta</h2>
              
              <div *ngIf="nextCard()" class="card-base shadow-lg border-4" 
                    [ngClass]="{
                      'bg-gray-700 border-gray-600 hover:scale-105 transition duration-300': gameActive(),
                      'border-green-500': !gameActive() && predictionResult() === 'correcta',
                      'border-red-500': !gameActive() && predictionResult() === 'incorrecta'
                    }">

                <!-- Muestra la carta si el juego terminó (fallo o mazo agotado) -->
                <div *ngIf="!gameActive() || predictionResult() !== null" class="w-full h-full relative p-2">
                  <span class="text-5xl font-extrabold absolute top-4 left-4" 
                        [ngClass]="{'text-red-600': isRed(nextCard()!.suit), 'text-gray-900': !isRed(nextCard()!.suit)}">
                    {{ nextCard()!.display }}
                  </span>
                  <span class="text-6xl absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2" 
                        [ngClass]="{'text-red-600': isRed(nextCard()!.suit), 'text-gray-900': !isRed(nextCard()!.suit)}">
                    {{ getSuitSymbol(nextCard()!.suit) }}
                  </span>
                  <span class="text-5xl font-extrabold absolute bottom-4 right-4 transform rotate-180" 
                        [ngClass]="{'text-red-600': isRed(nextCard()!.suit), 'text-gray-900': !isRed(nextCard()!.suit)}">
                    {{ nextCard()!.display }}
                  </span>
                </div>
                
                <!-- Tapa de la carta si el juego está activo -->
                <div *ngIf="gameActive() && predictionResult() === null" class="w-full h-full flex items-center justify-center text-4xl text-white font-bold">
                  ?
                </div>
              </div>
            </div>
          </div>
          <ng-template #noCard>
            <div class="card-base bg-gray-200 flex items-center justify-center text-lg text-gray-500">Mazo vacío</div>
          </ng-template>

          <!-- Botones de Predicción y Control -->
          <div *ngIf="gameActive() && nextCard()" class="flex justify-center space-x-4 mt-6">
            <button 
              (click)="makePrediction('mayor')"
              class="prediction-button bg-green-500 hover:bg-green-600"
            >
              <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M5 15l7-7 7 7" /></svg>
              Mayor
            </button>
            <button 
              (click)="makePrediction('menor')"
              class="prediction-button bg-red-500 hover:bg-red-600"
            >
              <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7" /></svg>
              Menor
            </button>
          </div>

          <!-- Botón de Reinicio de Juego -->
          <div class="flex justify-center mt-6">
            <button 
              (click)="iniciarJuego()"
              class="px-8 py-3 bg-indigo-600 text-white font-semibold rounded-full shadow-lg hover:bg-indigo-700 transition duration-200 transform hover:scale-[1.02]"
            >
              {{ gameActive() ? 'Reiniciar' : 'Jugar de Nuevo' }}
            </button>
          </div>
        </div>

        <!-- Columna de Ranking -->
        <div class="lg:col-span-1 bg-gray-800 p-6 rounded-xl shadow-2xl border-t-4 border-emerald-500">
          <h2 class="text-2xl font-bold text-emerald-500 mb-4 text-center">Top 10 Récords</h2>
          <p class="text-xs text-gray-400 mb-4 text-center">Máxima Racha de Aciertos</p>
          
          @if (isLoading()) {
            <div class="text-center p-8 text-gray-500">Cargando datos del ranking...</div>
          } @else if (ranking().length === 0) {
            <div class="text-center p-8 text-gray-500">¡Logra tu primer acierto para entrar al ranking!</div>
          } @else {
            <ol class="space-y-3">
              @for (entry of ranking(); track $index) {
                <li class="flex justify-between items-center p-3 rounded-lg shadow-md {{ $index < 3 ? 'bg-yellow-800 font-bold text-white' : 'bg-gray-700 text-gray-200' }}">
                  <div class="flex items-center space-x-3">
                    <span class="text-lg w-6 text-center {{ $index === 0 ? 'text-yellow-400' : 'text-gray-400' }}">#{{ $index + 1 }}</span>
                    <div class="text-sm">
                      <div class="text-white">
                        {{ entry.userId.substring(0, 4) + '...' + entry.userId.substring(entry.userId.length - 4) }}
                      </div>
                    </div>
                  </div>
                  <div class="text-right">
                    <span class="text-xl text-emerald-400">{{ entry.maxScore }}</span>
                    <span class="text-xs text-gray-400 block">puntos</span>
                  </div>
                </li>
              }
            </ol>
          }
        </div>
      </div>
    </div>
  `,
  // --- FIN DE PLANTILLA HTML INLINE ---

  // --- ESTILOS CSS INLINE ---
  styles: [`
    .card-base {
      width: 100px;
      height: 150px;
      border-radius: 8px;
      background-color: white;
      display: flex;
      align-items: center;
      justify-content: center;
      position: relative;
      flex-shrink: 0;
    }
    .prediction-button {
      @apply flex items-center space-x-1 px-6 py-3 text-lg text-white font-bold rounded-full shadow-lg transition duration-200 transform hover:scale-[1.05];
    }
  `],
  // --- FIN DE ESTILOS CSS INLINE ---
})
export class MayorMenorComponent implements OnInit{

  // --- Firebase/Firestore State ---
  db = signal<Firestore | null>(null);
  auth = signal<Auth | null>(null);
  userId = signal<string | null>(null);
  isAuthReady = signal<boolean>(false);
  ranking = signal<RankingEntry[]>([]);
  isLoading = signal<boolean>(true); 

  // --- Estado del Juego (Signals) ---
  deck = signal<Card[]>([]);
  score = signal(0);
  currentCard = signal<Card | null>(null);
  nextCard = signal<Card | null>(null);
  gameActive = signal(true);
  predictionResult = signal<'correcta' | 'incorrecta' | null>(null);
  
  // Se remueve el Router, ya que no se usa en el entorno de un solo archivo
  constructor() {}

  ngOnInit() {
    this.initializeFirebaseAndAuth();
  }

  // --- Lógica del Mazo y Juego ---

  private createAndShuffleDeck(): Card[] {
    const suits: Card['suit'][] = ['H', 'D', 'C', 'S'];
    const values = Array.from({ length: 13 }, (_, i) => i + 1); // [1, 2, ..., 13]
    
    const getDisplay = (value: number): string => {
      if (value === 1) return 'A';
      if (value === 11) return 'J';
      if (value === 12) return 'Q';
      if (value === 13) return 'K';
      return value.toString();
    };

    let newDeck: Card[] = [];
    for (const suit of suits) {
      for (const value of values) {
        newDeck.push({ value, suit, display: getDisplay(value) });
      }
    }

    // Algoritmo de Fisher-Yates para barajar
    for (let i = newDeck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [newDeck[i], newDeck[j]] = [newDeck[j], newDeck[i]];
    }

    return newDeck;
  }

  iniciarJuego() {
    const newDeck = this.createAndShuffleDeck();
    this.deck.set(newDeck);
    this.score.set(0);
    this.gameActive.set(true);
    this.predictionResult.set(null);
    
    // Repartir la primera carta
    this.drawNextCard(true); // El true indica que es el inicio del juego
  }

  // Reparte la siguiente carta del mazo (Next Card -> Current Card)
  private drawNextCard(isInitialDraw: boolean = false) {
    const newDeck = this.deck();
    
    // Si es la primera vez, extrae la primera carta
    let nextCurrentCard: Card | null = null;

    if (isInitialDraw) {
        // En la extracción inicial, shift() saca la carta y la remueve del array
        const card = newDeck.shift();
        nextCurrentCard = card || null;
    } else {
        // Cuando no es la extracción inicial, la carta siguiente ya está en nextCard()
        // La movemos a currentCard y luego removemos la carta del deck.
        nextCurrentCard = this.nextCard();
        if (nextCurrentCard) {
            newDeck.shift(); // Remueve la carta que acaba de pasar a currentCard
        }
    }
    
    this.currentCard.set(nextCurrentCard); // CORRECCIÓN IMPLÍCITA: nextCurrentCard es Card | null
    
    this.deck.set(newDeck);
    this.predictionResult.set(null);

    // Prepara la siguiente carta (si queda)
    this.nextCard.set(newDeck.length > 0 ? newDeck[0] : null);

    // Si no queda carta siguiente, el juego termina (éxito total)
    if (!this.nextCard() && !isInitialDraw) {
      this.gameActive.set(false);
      this.predictionResult.set('correcta'); 
      this.guardarPuntuacion();
    }
  }

  // Determina la predicción (Mayor o Menor)
  makePrediction(prediction: 'mayor' | 'menor') {
    // Usamos el operador de aserción no nula (!) aquí porque el *ngIf* en el template
    // y la verificación gameActive() garantizan que estas cartas existen cuando se llama
    if (!this.gameActive() || !this.currentCard() || !this.nextCard()) return;

    const current = this.currentCard()!.value;
    const next = this.nextCard()!.value;

    let isCorrect = false;

    // Si los valores son iguales, se considera una predicción incorrecta (para aumentar la dificultad)
    if (prediction === 'mayor') {
      isCorrect = next > current;
    } else if (prediction === 'menor') {
      isCorrect = next < current;
    }

    if (isCorrect) {
      this.score.update(s => s + 1);
      this.predictionResult.set('correcta');
      
      // Avanza el juego después de un breve retraso para la animación
      setTimeout(() => {
        this.drawNextCard();
      }, 700); 

    } else {
      // Si falla o es empate (que cuenta como fallo)
      this.predictionResult.set('incorrecta');
      this.gameActive.set(false);
      this.guardarPuntuacion(); // Game Over - Guardar puntuación máxima
    }
  }

  // --- Utils ---
  isRed(suit: Card['suit']): boolean {
    return suit === 'H' || suit === 'D';
  }
  
  getSuitSymbol(suit: Card['suit']): string {
    switch (suit) {
        case 'H': return '♥'; // Hearts
        case 'D': return '♦'; // Diamonds
        case 'C': return '♣'; // Clubs
        case 'S': return '♠'; // Spades
        default: return '';
    }
  }

  // --- Lógica de Firebase/Auth ---

  async initializeFirebaseAndAuth(): Promise<void> {
    try {
      const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';
      const firebaseConfig = JSON.parse(typeof __firebase_config !== 'undefined' ? __firebase_config : '{}');

      if (Object.keys(firebaseConfig).length === 0) {
        this.isLoading.set(false);
        this.iniciarJuego(); 
        return;
      }

      const app = initializeApp(firebaseConfig);
      const firestore = getFirestore(app);
      const authInstance = getAuth(app);

      this.db.set(firestore);
      this.auth.set(authInstance);

      if (typeof __initial_auth_token !== 'undefined') {
        await signInWithCustomToken(authInstance, __initial_auth_token);
      } else {
        await signInAnonymously(authInstance);
      }

      authInstance.onAuthStateChanged((user: User | null) => {
        const currentUserId = user ? user.uid : crypto.randomUUID();
        this.userId.set(currentUserId);
        this.isAuthReady.set(true);
        
        this.iniciarJuego();
        this.cargarRanking();
        this.isLoading.set(false);
      });
    } catch (error) {
      this.isLoading.set(false);
      this.iniciarJuego();
    }
  }

  // --- Lógica de Ranking ---

  getRankingCollection(db: Firestore): CollectionReference<RankingEntry> {
    const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';
    // Ruta pública para un ranking global: /artifacts/{appId}/public/data/mayor_menor_rankings
    return collection(db, `artifacts/${appId}/public/data/mayor_menor_rankings`) as CollectionReference<RankingEntry>;
  }

  cargarRanking(): void {
    const dbInstance = this.db();
    if (!dbInstance) return;

    // Consulta: Top 10 con la puntuación más alta (descendente)
    // NOTA: Se mantienen los dos 'orderBy' (maxScore, timestamp) porque este es un componente de Angular,
    // asumiendo que el índice compuesto necesario (maxScore descendente, timestamp descendente) ya existe en Firestore.
    // Si no existe, este query generará un error de índice en runtime, tal como el problema original.
    const rankingQuery = query(
      this.getRankingCollection(dbInstance),
      orderBy('maxScore', 'desc'), // Mayor puntuación es mejor
      orderBy('timestamp', 'desc'), // Desempate por el jugador más reciente
      limit(10)
    );

    onSnapshot(rankingQuery, (snapshot) => {
      const newRanking: RankingEntry[] = [];
      snapshot.forEach(doc => {
        newRanking.push(doc.data() as RankingEntry);
      });
      this.ranking.set(newRanking);
    }, (error) => {
      console.error('Error al cargar el ranking:', error);
      // Opcional: Podrías considerar aquí la misma estrategia de ordenar localmente si el error persiste.
    });
  }

  async guardarPuntuacion(): Promise<void> {
    const dbInstance = this.db();
    const currentUserId = this.userId();
    const currentScore = this.score();
    
    // Solo guarda si la base de datos está lista y el jugador tiene un score > 0
    if (!dbInstance || !currentUserId || currentScore === 0) return;

    const scoreData: Omit<RankingEntry, 'timestamp'> = {
      userId: currentUserId,
      maxScore: currentScore,
    };

    try {
      await addDoc(this.getRankingCollection(dbInstance), {
        ...scoreData,
        timestamp: serverTimestamp() // Usa el timestamp del servidor
      });
    } catch (error) {
      console.error("Error al guardar la puntuación:", error);
    }
  }

  // Utilidad para mostrar el UID completo o 'Cargando...' en el HTML
  get userIdDisplay(): string {
    const id = this.userId();
    return id ? id : 'Cargando...';
  }
}
