import { ChangeDetectionStrategy, Component, OnInit, signal, computed, PLATFORM_ID, inject } from '@angular/core';
import { CommonModule, isPlatformBrowser, NgClass } from '@angular/common'; 

// --- Firebase/Firestore Imports ---
import { initializeApp } from '@firebase/app';
import { getAuth, signInWithCustomToken, signInAnonymously, Auth, User } from '@firebase/auth';
import { getFirestore, Firestore, collection, query, limit, onSnapshot, orderBy, serverTimestamp, addDoc, CollectionReference, Timestamp } from '@firebase/firestore';

// --- Variables Globales del Entorno (necesarias para la autenticación en Canvas) ---
declare const __app_id: string;
declare const __firebase_config: string;
declare const __initial_auth_token: string;

// --- Definiciones de Tipos ---

interface QuizQuestion {
  question: string;
  options: string[];
  correctAnswer: string;
}

interface RankingEntry {
  userId: string;
  score: number;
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
    <div class="min-h-screen bg-gray-100 p-4 md:p-8 flex flex-col items-center font-['Inter']">
      
      <div class="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        <!-- Columna Principal del Juego -->
        <div class="lg:col-span-2 bg-white p-6 rounded-xl shadow-2xl border-t-4 border-purple-600">
          <h1 class="text-3xl font-extrabold text-purple-700 mb-2 text-center">Juego de Preguntados</h1>
          <p class="text-sm text-gray-500 mb-6 text-center">ID de Usuario: <span class="font-mono text-xs">{{ userIdDisplay }}</span></p>

          <!-- Marcador -->
          <div class="flex justify-between items-center mb-6 p-4 bg-purple-50 rounded-lg shadow-inner border border-purple-200">
            <div class="text-gray-600 font-semibold text-xl">
              Puntuación: <span class="text-purple-600 text-3xl font-mono">{{ score() }}</span>
            </div>
            <div class="text-gray-600 font-semibold text-xl">
              Pregunta: <span class="text-purple-600 text-3xl font-mono">{{ currentQuestionIndex() + 1 }} / {{ questions().length }}</span>
            </div>
          </div>
          
          @if (isLoading()) {
            <div class="text-center p-12 text-purple-500 font-semibold text-lg">
              Cargando preguntas y conectando al ranking...
            </div>
          } @else if (error()) {
            <div class="text-center p-8 bg-red-100 text-red-700 rounded-lg font-bold">
              Error: {{ error() }}
              <button (click)="loadQuestions()" class="mt-4 px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700">Reintentar</button>
            </div>
          } @else if (isGameOver()) {
            <!-- Pantalla de Fin de Juego -->
            <div class="text-center p-12 bg-green-50 border-4 border-green-500 rounded-xl shadow-lg">
              <h2 class="text-4xl font-extrabold text-green-700 mb-4">¡Juego Terminado!</h2>
              <p class="text-2xl text-gray-700 mb-6">Tu puntuación final es: <span class="font-bold text-green-600">{{ score() }}</span></p>
              
              <div *ngIf="gameStatus() === 'saving'" class="text-purple-500 font-semibold">
                  Guardando tu récord en el ranking...
              </div>
              <div *ngIf="gameStatus() === 'saved'" class="text-green-500 font-semibold">
                  ¡Récord guardado exitosamente!
              </div>

              <button 
                (click)="loadQuestions()"
                class="mt-8 px-8 py-3 bg-purple-600 text-white font-semibold rounded-full shadow-lg hover:bg-purple-700 transition duration-200 transform hover:scale-[1.02]"
              >
                Jugar de Nuevo
              </button>
            </div>
          } @else if (currentQuestion()) {
            <!-- Contenedor de la Pregunta -->
            <div class="p-6 bg-white rounded-xl shadow-lg border-b-4 border-purple-300">
              <p class="text-2xl font-bold text-gray-800 mb-6">{{ currentQuestion()!.question }}</p>
              
              <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                @for (option of currentQuestion()!.options; track option) {
                  <button 
                    (click)="selectAnswer(option)"
                    [disabled]="isAnswered()"
                    class="p-4 text-left rounded-lg transition duration-200 transform shadow-md text-gray-800 font-medium"
                    [ngClass]="getOptionClass(option)"
                  >
                    {{ option }}
                  </button>
                }
              </div>
            </div>
          }
        </div>

        <!-- Columna de Ranking -->
        <div class="lg:col-span-1 bg-gray-800 p-6 rounded-xl shadow-2xl border-t-4 border-yellow-500">
          <h2 class="text-2xl font-bold text-yellow-500 mb-4 text-center">Ranking Global</h2>
          <p class="text-xs text-gray-400 mb-4 text-center">Máxima Puntuación de la Sesión</p>
          
          @if (isRankingLoading()) {
            <div class="text-center p-8 text-gray-500">Cargando datos del ranking...</div>
          } @else if (ranking().length === 0) {
            <div class="text-center p-8 text-gray-500">¡Sé el primero en lograr una puntuación!</div>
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
                    <span class="text-xl text-yellow-400">{{ entry.score }}</span>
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
    .option-button {
      @apply bg-gray-100 hover:bg-gray-200;
    }
    .option-button.correct {
      @apply bg-green-500 text-white hover:bg-green-600 shadow-xl ring-2 ring-green-700;
    }
    .option-button.incorrect {
      @apply bg-red-500 text-white hover:bg-red-600 shadow-xl ring-2 ring-red-700;
    }
    .option-button.selected {
      @apply bg-purple-200 border-2 border-purple-500;
    }
    .option-button.disabled {
      @apply bg-gray-100 text-gray-400 cursor-not-allowed;
    }
  `],
  // --- FIN DE ESTILOS CSS INLINE ---
})
export class PreguntadosComponent implements OnInit {
  
  // --- Firebase/Firestore State ---
  db = signal<Firestore | null>(null);
  auth = signal<Auth | null>(null);
  userId = signal<string | null>(null);
  isAuthReady = signal<boolean>(false);
  ranking = signal<RankingEntry[]>([]);
  isRankingLoading = signal<boolean>(true); 

  // --- Estado del Juego ---
  questions = signal<QuizQuestion[]>([]);
  currentQuestionIndex = signal(0);
  score = signal(0);
  isLoading = signal(true);
  error = signal<string | null>(null);
  gameStatus = signal<'playing' | 'saving' | 'saved'>('playing');

  // Estado de la Pregunta Actual
  currentQuestion = signal<QuizQuestion | null>(null);
  selectedOption = signal<string | null>(null);
  isAnswered = signal(false);
  isCorrect = signal<boolean | null>(null);
  
  // Getters computados
  isGameOver = computed(() => this.currentQuestionIndex() >= this.questions().length && !this.isLoading());

  constructor() {
    // Si no es el entorno del navegador, no intentamos la inicialización
    if (!isPlatformBrowser(inject(PLATFORM_ID))) {
      this.isLoading.set(false);
    }
  }

  ngOnInit(): void {
    this.initializeFirebaseAndAuth();
  }

  // --- Lógica de Carga de Preguntas con LLM API ---

  async fetchQuestionsFromGemini(): Promise<QuizQuestion[]> {
    const systemPrompt = "Actúa como un generador de preguntas de trivia. Tu tarea es generar exactamente un objeto JSON estructurado que contenga una propiedad 'questions'. Esta propiedad debe ser un array de 10 preguntas de conocimiento general y cultura pop en español, de dificultad media. Cada pregunta debe tener propiedades: 'question' (string), 'options' (array de 4 strings), y 'correctAnswer' (string, que debe coincidir exactamente con una opción).";
    const userQuery = "Genera 10 preguntas de trivia de opción múltiple en español.";
    const apiKey = ""
    const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-09-2025:generateContent?key=${apiKey}`;

    const payload = {
        contents: [{ parts: [{ text: userQuery }] }],
        systemInstruction: { parts: [{ text: systemPrompt }] },
        generationConfig: {
            responseMimeType: "application/json",
            responseSchema: {
                type: "OBJECT",
                properties: {
                    questions: {
                        type: "ARRAY",
                        items: {
                            type: "OBJECT",
                            properties: {
                                question: { "type": "STRING" },
                                options: { "type": "ARRAY", "items": { "type": "STRING" } },
                                correctAnswer: { "type": "STRING" }
                            },
                            required: ["question", "options", "correctAnswer"]
                        }
                    }
                },
                required: ["questions"]
            }
        }
    };

    const maxRetries = 3;
    let delay = 1000;

    for (let i = 0; i < maxRetries; i++) {
        try {
            const response = await fetch(apiUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const result = await response.json();
            const jsonText = result.candidates?.[0]?.content?.parts?.[0]?.text;

            if (jsonText) {
                const parsedJson = JSON.parse(jsonText);
                return parsedJson.questions || [];
            }
            throw new Error("No se pudo obtener el texto JSON de la respuesta.");

        } catch (e) {
            console.error(`Intento ${i + 1} fallido:`, e);
            if (i < maxRetries - 1) {
                await new Promise(resolve => setTimeout(resolve, delay));
                delay *= 2;
            }
        }
    }
    return [];
  }

  async loadQuestions(): Promise<void> {
    this.isLoading.set(true);
    this.error.set(null);
    this.gameStatus.set('playing');
    
    const newQuestions = await this.fetchQuestionsFromGemini();

    if (newQuestions.length > 0) {
      this.questions.set(newQuestions);
      this.currentQuestionIndex.set(0);
      this.score.set(0);
      this.setQuestion(0);
      this.isLoading.set(false);
    } else {
      this.error.set('Error: No se pudieron cargar las preguntas del modelo. Revisa la consola para más detalles.');
      this.isLoading.set(false);
    }
  }

  setQuestion(index: number): void {
    if (index < this.questions().length) {
      this.currentQuestion.set(this.questions()[index]);
      this.resetAnswerState();
    } else {
      this.currentQuestion.set(null); 
      this.guardarPuntuacion(); // Fin del juego: Guardar la puntuación
    }
  }

  resetAnswerState(): void {
    this.selectedOption.set(null);
    this.isAnswered.set(false);
    this.isCorrect.set(null);
  }

  // --- Lógica de Respuesta ---

  selectAnswer(option: string): void {
    if (this.isAnswered() || this.isGameOver()) return;

    this.selectedOption.set(option);
    this.isAnswered.set(true);

    const isCorrect = option === this.currentQuestion()!.correctAnswer;
    this.isCorrect.set(isCorrect);

    if (isCorrect) {
      this.score.update(s => s + 1);
    }

    // Avanzar a la siguiente pregunta después de un breve retraso
    setTimeout(() => {
      this.goToNextQuestion();
    }, 1500);
  }

  goToNextQuestion(): void {
    this.currentQuestionIndex.update(index => index + 1);
    this.setQuestion(this.currentQuestionIndex());
  }

  // --- Utilitarios de vista (para las clases CSS) ---

  getOptionClass(option: string): any {
    const baseClass = 'option-button';
    if (!this.isAnswered()) {
        return [baseClass, 'bg-gray-100', 'hover:bg-gray-200', 'cursor-pointer']; 
    }

    const currentQ = this.currentQuestion();
    if (!currentQ) return [baseClass, 'disabled'];

    // Si la opción es correcta
    if (option === currentQ.correctAnswer) {
      return [baseClass, 'correct', 'cursor-default'];
    }

    // Si la opción fue seleccionada y es incorrecta
    if (option === this.selectedOption() && !this.isCorrect()) {
      return [baseClass, 'incorrect', 'cursor-default'];
    }

    // Las no seleccionadas ni correctas
    return [baseClass, 'disabled', 'cursor-default'];
  }
  
  // --- Lógica de Firebase/Auth y Ranking ---

  async initializeFirebaseAndAuth(): Promise<void> {
    try {
      const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';
      const firebaseConfig = JSON.parse(typeof __firebase_config !== 'undefined' ? __firebase_config : '{}');

      if (Object.keys(firebaseConfig).length === 0) {
        this.loadQuestions(); // Inicia el juego sin ranking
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
        
        this.loadQuestions();
        this.cargarRanking();
      });
    } catch (error) {
      console.error("Error durante la inicialización de Firebase:", error);
      this.loadQuestions();
    }
  }

  getRankingCollection(db: Firestore): CollectionReference<RankingEntry> {
    const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';
    // Ruta pública para un ranking global: /artifacts/{appId}/public/data/preguntados_rankings
    return collection(db, `artifacts/${appId}/public/data/preguntados_rankings`) as CollectionReference<RankingEntry>;
  }

  cargarRanking(): void {
    const dbInstance = this.db();
    if (!dbInstance) return;

    // Consulta: Top 10 con la puntuación más alta (descendente)
    const rankingQuery = query(
      this.getRankingCollection(dbInstance),
      orderBy('score', 'desc'), 
      orderBy('timestamp', 'desc'), 
      limit(10)
    );

    onSnapshot(rankingQuery, (snapshot) => {
      const newRanking: RankingEntry[] = [];
      snapshot.forEach(doc => {
        newRanking.push(doc.data() as RankingEntry);
      });
      this.ranking.set(newRanking);
      this.isRankingLoading.set(false);
    }, (error) => {
      console.error('Error al cargar el ranking:', error);
      this.isRankingLoading.set(false);
    });
  }

  async guardarPuntuacion(): Promise<void> {
    const dbInstance = this.db();
    const currentUserId = this.userId();
    const currentScore = this.score();
    
    // Solo guarda si la base de datos está lista y el jugador tiene un score > 0
    if (!dbInstance || !currentUserId || currentScore === 0) {
        this.gameStatus.set('saved'); // Si no hay DB o score es 0, al menos mostramos el fin del juego
        return;
    }

    this.gameStatus.set('saving');

    const scoreData: Omit<RankingEntry, 'timestamp'> = {
      userId: currentUserId,
      score: currentScore,
    };

    try {
      await addDoc(this.getRankingCollection(dbInstance), {
        ...scoreData,
        timestamp: serverTimestamp() 
      });
      this.gameStatus.set('saved');
    } catch (error) {
      console.error("Error al guardar la puntuación:", error);
      this.gameStatus.set('saved');
    }
  }

  // Utilidad para mostrar el UID completo o 'Cargando...' en el HTML
  get userIdDisplay(): string {
    const id = this.userId();
    return id ? id : 'Cargando...';
  }
}
