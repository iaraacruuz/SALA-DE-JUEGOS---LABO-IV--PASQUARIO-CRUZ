import { ChangeDetectionStrategy, Component, OnInit, signal, computed, inject } from '@angular/core';
import { CommonModule, NgClass } from '@angular/common'; 
import { FormsModule } from '@angular/forms'; 

// --- Firebase/Firestore Imports ---
import { initializeApp } from '@firebase/app';
import { getAuth, signInWithCustomToken, signInAnonymously, Auth, User } from '@firebase/auth';
import { getFirestore, Firestore, collection, query, limit, onSnapshot, orderBy, serverTimestamp, addDoc, CollectionReference, Timestamp } from '@firebase/firestore';

// --- Variables Globales del Entorno (necesarias para la autenticación en Canvas) ---
// Estas variables se declaran pero su valor se proporciona en tiempo de ejecución por el entorno.
declare const __app_id: string;
declare const __firebase_config: string;
declare const __initial_auth_token: string;

// Definición de la estructura de un registro de ranking
interface RankingEntry {
  userId: string;
  failedAttempts: number;
  word: string;
  timestamp: Timestamp;
}

@Component({
  selector: 'app-root', // Selector principal para que la aplicación se ejecute
  standalone: true,
  // Dependencias necesarias para el componente
  imports: [CommonModule, NgClass, FormsModule], 
  changeDetection: ChangeDetectionStrategy.OnPush,

  // --- PLANTILLA HTML INLINE (Basada en ahorcado.component.html) ---
  template: `
    <script src="https://cdn.tailwindcss.com"></script>
    <div class="min-h-screen bg-gray-100 p-4 md:p-8 flex flex-col items-center justify-center font-['Inter']">
      
      <!-- Modal de Confirmación -->
      @if (mostrarConfirmacionSalir()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
          <div class="bg-white p-6 rounded-lg shadow-xl max-w-sm w-full">
            <h3 class="text-xl font-bold mb-4 text-gray-800">¿Reiniciar Juego?</h3>
            <p class="mb-6 text-gray-600">Si reinicias ahora, perderás el progreso de la partida actual.</p>
            <div class="flex justify-end space-x-3">
              <button 
                (click)="ocultarConfirmacion()" 
                class="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-200 rounded-lg hover:bg-gray-300 transition duration-150"
              >
                Cancelar
              </button>
              <button 
                (click)="reiniciarOConfirmar()" 
                class="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-lg shadow-md hover:bg-red-700 transition duration-150"
              >
                Reiniciar
              </button>
            </div>
          </div>
        </div>
      }

      <div class="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        <!-- Columna Principal del Juego -->
        <div class="lg:col-span-2 bg-white p-6 rounded-xl shadow-2xl border-t-4 border-indigo-600">
          <h1 class="text-3xl font-extrabold text-indigo-700 mb-4 text-center">Juego del Ahorcado (Angular Signals)</h1>
          <p class="text-xs text-gray-500 mb-6 text-center">ID de Usuario: <span class="font-mono text-xs">{{ userIdDisplay }}</span></p>

          <!-- Zona de Visualización del Ahorcado y Mensajes -->
          <div class="text-center mb-6">
            <div class="h-40 flex items-center justify-center bg-gray-50 rounded-lg mb-4 border border-gray-200">
              <!-- Dibujo del Ahorcado (Usamos un SVG simple para la horca) -->
              <svg viewBox="0 0 100 100" class="w-24 h-24 text-red-500">
                <!-- Base -->
                <line x1="10" y1="90" x2="90" y2="90" stroke="currentColor" stroke-width="4" />
                <!-- Poste Vertical -->
                <line x1="20" y1="90" x2="20" y2="10" stroke="currentColor" stroke-width="4" />
                <!-- Viga Horizontal -->
                <line x1="20" y1="10" x2="70" y2="10" stroke="currentColor" stroke-width="4" />
                <!-- Cuerda -->
                <line x1="70" y1="10" x2="70" y2="20" stroke="currentColor" stroke-width="2" />
                
                <!-- Partes del Cuerpo basadas en intentosFallidos() -->
                @if (intentosFallidos() > 0) {
                  <!-- Cabeza -->
                  <circle cx="70" cy="28" r="8" stroke="currentColor" stroke-width="2" fill="none" />
                }
                @if (intentosFallidos() > 1) {
                  <!-- Cuerpo -->
                  <line x1="70" y1="36" x2="70" y2="60" stroke="currentColor" stroke-width="2" />
                }
                @if (intentosFallidos() > 2) {
                  <!-- Brazo Izquierdo -->
                  <line x1="70" y1="40" x2="60" y2="50" stroke="currentColor" stroke-width="2" />
                }
                @if (intentosFallidos() > 3) {
                  <!-- Brazo Derecho -->
                  <line x1="70" y1="40" x2="80" y2="50" stroke="currentColor" stroke-width="2" />
                }
                @if (intentosFallidos() > 4) {
                  <!-- Pierna Izquierda -->
                  <line x1="70" y1="60" x2="60" y2="75" stroke="currentColor" stroke-width="2" />
                }
                @if (intentosFallidos() > 5) {
                  <!-- Pierna Derecha (GAME OVER) -->
                  <line x1="70" y1="60" x2="80" y2="75" stroke="currentColor" stroke-width="2" />
                }
              </svg>
            </div>
            
            <p class="text-4xl md:text-5xl font-mono tracking-widest text-gray-800 mb-4">{{ palabraActual() }}</p>
            
            <div class="text-sm font-semibold mb-2">
              Fallos: 
              <span class="text-red-600">{{ intentosFallidos() }} / {{ intentosMaximos }}</span> 
              <span class="text-gray-500 italic">({{ letrasErradasDisplay }})</span>
            </div>

            @if (juegoTerminado()) {
              <div class="p-3 rounded-lg shadow-md font-bold text-lg {{ haGanado() ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700' }}">
                {{ mensajeJuego() }}
              </div>
            } @else {
              <div class="p-3 text-sm text-gray-600">
                ¡Adivina la palabra! Usa el teclado de abajo.
              </div>
            }
          </div>

          <!-- Teclado de Letras -->
          <div class="grid grid-cols-7 gap-2">
            @for (letra of abecedario; track letra) {
              <button 
                (click)="adivinarLetra(letra)"
                [disabled]="esLetraUsada(letra) || juegoTerminado()"
                class="p-2 text-lg font-bold rounded-lg shadow-md transition duration-150 transform hover:scale-105"
                [ngClass]="{
                  'bg-green-500 text-white hover:bg-green-600': letrasAdivinadas().has(letra),
                  'bg-red-500 text-white hover:bg-red-600': letrasErradas().has(letra),
                  'bg-indigo-500 text-white hover:bg-indigo-600': !esLetraUsada(letra) && !juegoTerminado(),
                  'bg-gray-300 text-gray-500 cursor-not-allowed shadow-inner': esLetraUsada(letra) || juegoTerminado()
                }"
              >
                {{ letra }}
              </button>
            }
          </div>

          <!-- Botones de Acción -->
          <div class="flex justify-center space-x-4 mt-6">
            <button 
              (click)="reiniciarOConfirmar()"
              class="px-6 py-2 bg-indigo-600 text-white font-semibold rounded-full shadow-lg hover:bg-indigo-700 transition duration-200 transform hover:scale-[1.02]"
            >
              @if (juegoTerminado()) {
                Jugar de Nuevo
              } @else {
                Reiniciar Juego
              }
            </button>
          </div>
        </div>

        <!-- Columna de Ranking -->
        <div class="lg:col-span-1 bg-white p-6 rounded-xl shadow-2xl border-t-4 border-emerald-600">
          <h2 class="text-2xl font-bold text-emerald-700 mb-4 text-center">Top 10 Ranking</h2>
          
          @if (isLoading()) {
            <div class="text-center p-8 text-gray-500">Cargando datos del ranking...</div>
          } @else if (ranking().length === 0) {
            <div class="text-center p-8 text-gray-500">Sé el primero en jugar y registrar una puntuación!</div>
          } @else {
            <ol class="space-y-3">
              @for (entry of ranking(); track $index) {
                <li class="flex justify-between items-center p-3 rounded-lg shadow-sm {{ $index < 3 ? 'bg-yellow-100 font-bold' : 'bg-gray-50' }}">
                  <div class="flex items-center space-x-3">
                    <span class="text-lg w-6 text-center {{ $index === 0 ? 'text-yellow-600' : 'text-gray-600' }}">#{{ $index + 1 }}</span>
                    <div class="text-sm">
                      <div class="text-gray-800">
                        <!-- Mostramos una versión truncada del ID de usuario -->
                        {{ entry.userId.substring(0, 4) + '...' + entry.userId.substring(entry.userId.length - 4) }}
                      </div>
                      <div class="text-xs text-gray-500 italic">
                        Palabra: {{ entry.word }}
                      </div>
                    </div>
                  </div>
                  <div class="text-right">
                    <span class="text-xl text-emerald-600">{{ entry.failedAttempts }}</span>
                    <span class="text-xs text-gray-500 block">fallos</span>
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
    /* Aseguramos que la horca tenga el color correcto */
    svg {
      stroke: #374151; /* Color gris oscuro para el SVG */
    }
  `],
  // --- FIN DE ESTILOS CSS INLINE ---
})
export class AhorcadoComponent implements OnInit {
  
  // --- Firebase/Firestore State ---
  db = signal<Firestore | null>(null);
  auth = signal<Auth | null>(null);
  userId = signal<string | null>(null);
  isAuthReady = signal<boolean>(false);
  ranking = signal<RankingEntry[]>([]);
  
  // Lista de palabras posibles para adivinar
  private palabrasSecretas: string[] = ['ANGULAR', 'TYPESCRIPT', 'COMPONENTE', 'MODULO', 'STANDALONE', 'INYECCION', 'SEÑALES'];
  
  // Estado del juego
  palabraSecreta = signal<string>('');
  letrasAdivinadas = signal<Set<string>>(new Set());
  letrasErradas = signal<Set<string>>(new Set());
  intentosMaximos = 6;
  mensajeJuego = signal<string>('');
  isLoading = signal<boolean>(true); // Para la carga inicial de Firebase
  
  // Estado para el modal de confirmación (uso en la plantilla)
  mostrarConfirmacionSalir = signal(false); 

  // Propiedades calculadas (Signals)
  // Devuelve el número de intentos fallidos
  intentosFallidos = computed(() => this.letrasErradas().size);
  
  // Devuelve la palabra con guiones bajos para las letras no adivinadas
  palabraActual = computed(() => {
    return this.palabraSecreta().split('').map(letra => 
      this.letrasAdivinadas().has(letra) ? letra : '_'
    ).join(' ');
  });

  // Determina si el juego ha finalizado (ganado o perdido)
  juegoTerminado = computed(() => {
    return this.intentosFallidos() >= this.intentosMaximos || this.palabraActual().replace(/ /g, '') === this.palabraSecreta();
  });

  // Determina si el jugador ha ganado
  haGanado = computed(() => 
    this.palabraActual().replace(/ /g, '') === this.palabraSecreta()
  );

  ngOnInit(): void {
    // Inicializa Firebase/Auth/Firestore al inicio
    this.initializeFirebaseAndAuth();
  }

  // --- Lógica de Firebase/Auth ---
  async initializeFirebaseAndAuth(): Promise<void> {
    try {
      // 1. Obtener configuración del entorno
      const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';
      const firebaseConfig = JSON.parse(typeof __firebase_config !== 'undefined' ? __firebase_config : '{}');

      if (Object.keys(firebaseConfig).length === 0) {
        console.error("Firebase config not found. Cannot connect to database.");
        this.isLoading.set(false);
        return;
      }

      // 2. Inicializar App y Servicios
      const app = initializeApp(firebaseConfig);
      const firestore = getFirestore(app);
      const authInstance = getAuth(app);

      this.db.set(firestore);
      this.auth.set(authInstance);

      // 3. Autenticación
      if (typeof __initial_auth_token !== 'undefined') {
        await signInWithCustomToken(authInstance, __initial_auth_token);
      } else {
        await signInAnonymously(authInstance);
      }

      // 4. Listener de estado de autenticación para obtener el UID
      authInstance.onAuthStateChanged((user: User | null) => {
        const currentUserId = user ? user.uid : crypto.randomUUID();
        this.userId.set(currentUserId);
        this.isAuthReady.set(true);
        
        // Una vez listos, iniciamos el juego y cargamos el ranking
        this.iniciarJuego();
        this.cargarRanking();
        this.isLoading.set(false);
        console.log(`Usuario autenticado: ${currentUserId}`);
      });
    } catch (error) {
      console.error("Error durante la inicialización de Firebase:", error);
      this.isLoading.set(false);
    }
  }

  // --- Lógica de Ranking ---
  getRankingCollection(db: Firestore): CollectionReference<RankingEntry> {
    const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';
    // Define la ruta de la colección pública para el ranking: /artifacts/{appId}/public/data/hangman_rankings
    return collection(db, `artifacts/${appId}/public/data/hangman_rankings`) as CollectionReference<RankingEntry>;
  }

  cargarRanking(): void {
    const dbInstance = this.db();
    if (!dbInstance) return;

    // Consulta: Top 10 con menos intentos fallidos (ascendente)
    const rankingQuery = query(
      this.getRankingCollection(dbInstance),
      orderBy('failedAttempts', 'asc'), // El menor número de fallos es mejor
      orderBy('timestamp', 'desc'),      // Desempate por el jugador más reciente
      limit(10)
    );

    // Suscripción en tiempo real al ranking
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
    // Solo guarda si la base de datos está lista, el usuario está autenticado y el jugador ganó.
    if (!dbInstance || !currentUserId || !this.haGanado()) return;

    const scoreData: Omit<RankingEntry, 'timestamp'> = {
      userId: currentUserId,
      failedAttempts: this.intentosFallidos(),
      word: this.palabraSecreta(),
    };

    try {
      await addDoc(this.getRankingCollection(dbInstance), {
        ...scoreData,
        timestamp: serverTimestamp() // Usa el timestamp del servidor para la hora de registro
      });
      console.log("Puntuación guardada con éxito.");
      this.mensajeJuego.set(`¡Felicidades, has ganado! Tu puntuación (${this.intentosFallidos()} fallos) ha sido registrada.`);
    } catch (error) {
      console.error("Error al guardar la puntuación:", error);
      this.mensajeJuego.set(`¡Ganaste! Pero hubo un error al registrar tu puntuación.`);
    }
  }

  // --- Lógica del Juego ---

  iniciarJuego(): void {
    // Reinicia todos los estados del juego
    const palabra = this.palabrasSecretas[Math.floor(Math.random() * this.palabrasSecretas.length)];
    this.palabraSecreta.set(palabra);
    this.letrasAdivinadas.set(new Set());
    this.letrasErradas.set(new Set());
    this.mensajeJuego.set('');
    this.mostrarConfirmacionSalir.set(false);
  }

  // Genera el abecedario A-Z
  get abecedario(): string[] {
    return Array.from({ length: 26 }, (_, i) => String.fromCharCode(65 + i));
  }

  // Devuelve las letras erradas como una cadena separada por comas
  get letrasErradasDisplay(): string {
    return Array.from(this.letrasErradas()).join(', ');
  }

  // Maneja el clic en el botón de letra
  adivinarLetra(letra: string): void {
    if (this.juegoTerminado() || this.esLetraUsada(letra)) {
      return;
    }

    // Comprobamos si la letra es correcta
    if (this.palabraSecreta().includes(letra)) {
      // Letra correcta: se añade al conjunto de letras adivinadas
      this.letrasAdivinadas.update(set => {
        set.add(letra);
        // Retorna un nuevo Set para asegurar que el signal se dispare
        return new Set(set); 
      });
      
      // Chequeo de ganar (después de actualizar el estado)
      if (this.palabraActual().replace(/ /g, '') === this.palabraSecreta()) {
        this.guardarPuntuacion(); // Llama a guardar ranking si ganó
      }
    } else {
      // Letra incorrecta: se añade al conjunto de letras erradas
      this.letrasErradas.update(set => {
        set.add(letra);
        return new Set(set);
      });
      
      // Chequeo de perder (se usa 'intentosFallidos()' que se actualizó)
      if (this.intentosFallidos() >= this.intentosMaximos) {
        this.mensajeJuego.set(`¡Juego terminado! La palabra era: ${this.palabraSecreta()}`);
      }
    }
  }

  // Verifica si una letra ya fue usada
  esLetraUsada(letra: string): boolean {
    return this.letrasAdivinadas().has(letra) || this.letrasErradas().has(letra);
  }

  // --- Lógica del Modal de Confirmación ---
  
  // Muestra el modal solo si el juego no ha terminado
  mostrarConfirmacion(): void {
    if (!this.juegoTerminado()) {
      this.mostrarConfirmacionSalir.set(true);
    } else {
      this.iniciarJuego(); // Si ya terminó, reinicia directamente
    }
  }

  ocultarConfirmacion(): void {
    this.mostrarConfirmacionSalir.set(false);
  }

  // Función usada tanto para confirmar la salida (reiniciar) como para Jugar de Nuevo
  reiniciarOConfirmar(): void {
    if (this.mostrarConfirmacionSalir()) {
      this.ocultarConfirmacion();
    }
    this.iniciarJuego(); 
  }

  // Utilidad para mostrar el UID completo o 'Cargando...' en el HTML
  get userIdDisplay(): string {
    const id = this.userId();
    return id ? id : 'Cargando...';
  }
}
