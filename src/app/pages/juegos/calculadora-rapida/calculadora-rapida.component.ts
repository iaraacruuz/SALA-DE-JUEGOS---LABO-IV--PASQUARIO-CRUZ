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

// Definición de las operaciones disponibles
interface Operation {
  label: string;
  apply: (n: number) => number;
}

// Definición de la estructura de un registro de ranking
interface RankingEntry {
  userId: string;
  minMoves: number;
  target: number;
  timestamp: Timestamp;
}

@Component({
  selector: 'app-root', // Debe ser app-root para ser el componente principal ejecutable aquí
  standalone: true,
  imports: [CommonModule, NgClass], 
  changeDetection: ChangeDetectionStrategy.OnPush,

  // --- PLANTILLA HTML INLINE ---
  template: `
    <script src="https://cdn.tailwindcss.com"></script>
    <div class="min-h-screen bg-gray-900 p-4 md:p-8 flex flex-col items-center justify-center font-['Inter']">
      
      <div class="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        <!-- Columna Principal del Juego -->
        <div class="lg:col-span-2 bg-gray-800 p-6 rounded-xl shadow-2xl border-t-4 border-indigo-500">
          <h1 class="text-3xl font-extrabold text-white mb-2 text-center">Calculadora Objetivo</h1>
          <p class="text-sm text-gray-400 mb-6 text-center">ID de Usuario: <span class="font-mono text-xs">{{ userIdDisplay }}</span></p>

          <!-- Tablero de Juego -->
          <div class="bg-gray-700 p-6 rounded-xl shadow-inner mb-6">
            <div class="flex justify-between items-center mb-4">
              <div class="text-gray-300 font-semibold text-xl">
                Objetivo: <span class="text-green-400 text-3xl font-mono">{{ targetNumber() }}</span>
              </div>
              <div class="text-gray-300 font-semibold text-xl">
                Movimientos: <span class="text-indigo-400 text-3xl font-mono">{{ moves() }}</span>
              </div>
            </div>

            <!-- Pantalla de la Calculadora -->
            <div class="bg-black text-white p-4 rounded-lg text-right text-6xl font-mono mb-6 shadow-lg">
              {{ currentNumber() }}
            </div>

            <!-- Mensajes y Estado -->
            @if (isGameOver()) {
              <div class="p-4 rounded-lg font-bold text-center text-xl shadow-md"
                   [ngClass]="{
                     'bg-green-600 text-white': gameStatus() === 'win',
                     'bg-yellow-600 text-white': gameStatus() === 'score_saved'
                   }"
              >
                {{ message() }}
              </div>
            } @else {
              <div class="p-2 text-center text-gray-400 text-sm">
                Aplica operaciones para alcanzar el número objetivo.
              </div>
            }
          </div>

          <!-- Botones de Operación -->
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-4">
            @for (op of operations; track op.label) {
              <button 
                (click)="applyOperation(op)"
                [disabled]="isGameOver()"
                class="p-4 text-3xl font-bold rounded-lg transition duration-150 transform shadow-lg"
                [ngClass]="{
                  'bg-indigo-600 text-white hover:bg-indigo-700 hover:scale-105': !isGameOver(),
                  'bg-gray-600 text-gray-400 cursor-not-allowed': isGameOver()
                }"
              >
                {{ op.label }}
              </button>
            }
          </div>

          <!-- Botón de Reinicio -->
          <div class="flex justify-center mt-6">
            <button 
              (click)="startNewGame()"
              class="px-8 py-3 bg-red-600 text-white font-semibold rounded-full shadow-xl hover:bg-red-700 transition duration-200 transform hover:scale-[1.02]"
            >
              Nuevo Juego
            </button>
          </div>
        </div>

        <!-- Columna de Ranking -->
        <div class="lg:col-span-1 bg-gray-800 p-6 rounded-xl shadow-2xl border-t-4 border-emerald-500">
          <h2 class="text-2xl font-bold text-emerald-500 mb-4 text-center">Ranking - Menos Movimientos</h2>
          
          @if (isLoading()) {
            <div class="text-center p-8 text-gray-500">Cargando datos del ranking...</div>
          } @else if (ranking().length === 0) {
            <div class="text-center p-8 text-gray-500">¡Sé el primero en completar un desafío!</div>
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
                      <div class="text-xs text-gray-400 italic">
                        Meta: {{ entry.target }}
                      </div>
                    </div>
                  </div>
                  <div class="text-right">
                    <span class="text-xl text-emerald-400">{{ entry.minMoves }}</span>
                    <span class="text-xs text-gray-400 block">movs</span>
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
    /* No se requieren estilos CSS específicos más allá de Tailwind */
  `],
  // --- FIN DE ESTILOS CSS INLINE ---
})
export class CalculadoraRapidaComponent implements OnInit {
  
  // --- Firebase/Firestore State ---
  db = signal<Firestore | null>(null);
  auth = signal<Auth | null>(null);
  userId = signal<string | null>(null);
  isAuthReady = signal<boolean>(false);
  ranking = signal<RankingEntry[]>([]);
  isLoading = signal<boolean>(true); 

  // --- Game State ---
  currentNumber = signal<number>(0);
  targetNumber = signal<number>(0);
  moves = signal<number>(0);
  gameStatus = signal<'playing' | 'win' | 'score_saved'>('playing');

  // Computed signal para determinar si el juego terminó
  isGameOver = computed(() => this.gameStatus() === 'win' || this.gameStatus() === 'score_saved');
  
  // Mensaje a mostrar al usuario
  message = computed(() => {
    switch (this.gameStatus()) {
      case 'win':
        return `¡Objetivo alcanzado en ${this.moves()} movimientos! Guardando tu puntuación...`;
      case 'score_saved':
        return `¡Puntuación registrada! Movimientos: ${this.moves()}`;
      default:
        return 'Aplica operaciones para alcanzar el número objetivo.';
    }
  });

  // Operaciones disponibles
  operations: Operation[] = [
    { label: '+1', apply: (n) => n + 1 },
    { label: '+5', apply: (n) => n + 5 },
    { label: 'x2', apply: (n) => n * 2 },
    { label: '-3', apply: (n) => n - 3 },
  ];

  ngOnInit(): void {
    this.initializeFirebaseAndAuth();
  }

  // --- Lógica de Inicialización ---

  startNewGame(): void {
    this.currentNumber.set(0);
    this.moves.set(0);
    this.gameStatus.set('playing');
    
    // Generar número objetivo aleatorio entre 20 y 50
    const newTarget = Math.floor(Math.random() * (50 - 20 + 1)) + 20;
    this.targetNumber.set(newTarget);
    console.log(`Nuevo juego iniciado. Objetivo: ${newTarget}`);
  }

  // --- Lógica del Juego ---

  applyOperation(op: Operation): void {
    if (this.isGameOver()) return;

    this.currentNumber.update(n => op.apply(n));
    this.moves.update(m => m + 1);

    if (this.currentNumber() === this.targetNumber()) {
      this.gameStatus.set('win');
      this.guardarPuntuacion();
    }
  }

  // --- Lógica de Firebase/Auth ---

  async initializeFirebaseAndAuth(): Promise<void> {
    try {
      const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';
      const firebaseConfig = JSON.parse(typeof __firebase_config !== 'undefined' ? __firebase_config : '{}');

      if (Object.keys(firebaseConfig).length === 0) {
        console.error("Firebase config not found. Cannot connect to database.");
        this.isLoading.set(false);
        this.startNewGame(); // Inicia el juego aunque no haya DB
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
        
        this.startNewGame();
        this.cargarRanking();
        this.isLoading.set(false);
        console.log(`Usuario autenticado: ${currentUserId}`);
      });
    } catch (error) {
      console.error("Error durante la inicialización de Firebase:", error);
      this.isLoading.set(false);
      this.startNewGame();
    }
  }

  // --- Lógica de Ranking ---

  getRankingCollection(db: Firestore): CollectionReference<RankingEntry> {
    const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';
    // Ruta pública para un ranking global: /artifacts/{appId}/public/data/calculator_rankings
    return collection(db, `artifacts/${appId}/public/data/calculator_rankings`) as CollectionReference<RankingEntry>;
  }

  cargarRanking(): void {
    const dbInstance = this.db();
    if (!dbInstance) return;

    // Consulta: Top 10 con menos movimientos (ascendente)
    const rankingQuery = query(
      this.getRankingCollection(dbInstance),
      orderBy('minMoves', 'asc'), // Menos movimientos es mejor
      orderBy('timestamp', 'desc'), // Desempate por tiempo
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
    });
  }

  async guardarPuntuacion(): Promise<void> {
    const dbInstance = this.db();
    const currentUserId = this.userId();
    // Solo guarda si la base de datos está lista y el juego fue ganado.
    if (!dbInstance || !currentUserId || this.gameStatus() !== 'win') return;

    const scoreData: Omit<RankingEntry, 'timestamp'> = {
      userId: currentUserId,
      minMoves: this.moves(),
      target: this.targetNumber(),
    };

    try {
      await addDoc(this.getRankingCollection(dbInstance), {
        ...scoreData,
        timestamp: serverTimestamp() // Usa el timestamp del servidor
      });
      this.gameStatus.set('score_saved');
    } catch (error) {
      console.error("Error al guardar la puntuación:", error);
      // Mantenemos el estado 'win' si el guardado falla para no confundir al usuario
    }
  }

  // Utilidad para mostrar el UID completo o 'Cargando...' en el HTML
  get userIdDisplay(): string {
    const id = this.userId();
    return id ? id : 'Cargando...';
  }
}
