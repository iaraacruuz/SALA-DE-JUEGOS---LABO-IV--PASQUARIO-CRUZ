import { Injectable } from '@angular/core';

// Nota: Las siguientes variables globales se inyectan automáticamente en el entorno Canvas.
declare const __app_id: string | undefined;
declare const __initial_auth_token: string | undefined;
declare const __firebase_config: string | undefined;

/**
 * Interface para la estructura de una pregunta de Quiz.
 */
export interface Question {
	id: number;
	question: string;
	options: string[];
	correctAnswer: string;
	category: string;
	imageUrl?: string; // Opcional: URL de la imagen (por ejemplo, banderas)
	imageType?: 'flag' | 'person' | 'other'; // Tipo de imagen
}

@Injectable({
	providedIn: 'root'
})
export class TriviaService {

	private readonly GEMINI_API_KEY = "AIzaSyBIvmFon9PLb5wfty08bygcB2tvpp4QU38";
	private readonly GEMINI_MODEL_NAME = 'gemini-2.5-flash-preview-09-2025';

	// OpenTDB queda como un respaldo si Gemini falla.
	private readonly OPENTDB_API_URL = 'https://opentdb.com/api.php?amount=10&difficulty=medium&type=multiple&encode=base64';

	constructor() { }

	
	async getQuestions(): Promise<Question[]> {
		
		try {
			const geminiQuestions = await this.getGeminiQuestions();
			if (geminiQuestions.length > 0) {
				console.log('Preguntas obtenidas con éxito de Gemini (en español).');
				return geminiQuestions;
			}
		} catch (geminiError) {
			console.warn('Fallo al obtener preguntas de Gemini. Intentando con OpenTDB (idioma mixto/inglés).', geminiError);
		}

		
		try {
			const openTDBQuestions = await this.getOpenTDBQuestions();
			if (openTDBQuestions.length > 0) {
				console.log('Preguntas obtenidas con éxito de OpenTDB.');
				return openTDBQuestions;
			}
		} catch (error) {
			console.warn('Fallo al obtener preguntas de OpenTDB.');
		}

		// 3. Si ambas fallan, cargar respaldo 
		return this.getFallbackQuestions();
	}

	

	/**
	 * Intento de obtener preguntas de Gemini (código original).
	 */
	private async getGeminiQuestions(): Promise<Question[]> {
		// Solución al error ts(2367): Solo verificamos si la clave API está presente.
		if (!this.GEMINI_API_KEY) {
			console.warn("GEMINI_API_KEY no está definida. Saltando la llamada a Gemini.");
			return [];
		}

		const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${this.GEMINI_MODEL_NAME}:generateContent?key=${this.GEMINI_API_KEY}`;
		// Se mantiene la instrucción en ESPAÑOL
		const userQuery = `Genera un array de 10 preguntas de trivia de cultura general en ESPAÑOL. Cada pregunta debe tener una categoría, el texto de la pregunta, cuatro opciones de respuesta (incluyendo la correcta) y la respuesta correcta explícita. Asegúrate de que las opciones estén mezcladas y sean plausibles.`;

		
		const maxRetries = 3;
		let lastError;

		for (let i = 0; i < maxRetries; i++) {
			try {
				const payload = {
					contents: [{ parts: [{ text: userQuery }] }],
					generationConfig: {
						responseMimeType: "application/json",
						responseSchema: {
							type: "ARRAY",
							items: {
								type: "OBJECT",
								properties: {
									"question": { "type": "STRING" },
									"options": { "type": "ARRAY", "items": { "type": "STRING" } },
									"correctAnswer": { "type": "STRING" },
									"category": { "type": "STRING" }
								},
								required: ["question", "options", "correctAnswer", "category"]
							}
						}
					}
				};

				const response = await fetch(apiUrl, {
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify(payload)
				});

				if (!response.ok) {
					
					throw new Error(`Error en la llamada al API: ${response.statusText} (${response.status})`);
				}

				const result = await response.json();
				const candidate = result.candidates?.[0];

				if (candidate && candidate.content?.parts?.[0]?.text) {
					const jsonText = candidate.content.parts[0].text;
					const rawQuestions = JSON.parse(jsonText);

					return rawQuestions.map((q: any, index: number) => ({
						id: index + 1,
						question: q.question,
						options: q.options,
						correctAnswer: q.correctAnswer,
						category: q.category
					}));
				} else {
					throw new Error("Respuesta de la API incompleta o sin contenido.");
				}
			} catch (error) {
				lastError = error;
				if (i < maxRetries - 1) {
					const delay = Math.pow(2, i) * 1000; // 1s, 2s, 4s
					await new Promise(resolve => setTimeout(resolve, delay));
				}
			}
		}

		// lanza el último error
		throw lastError;
	}


	// --- Lógica para OpenTDB (Prioridad 2) ---

	/**
	 * Genera preguntas de trivia usando la API gratuita de OpenTDB (Open Trivia Database).
	 * La respuesta se codifica en Base64 para manejar caracteres especiales y UTF-8.
	 */
	private async getOpenTDBQuestions(): Promise<Question[]> {
		const response = await fetch(this.OPENTDB_API_URL);

		if (!response.ok) {
			throw new Error(`Error en la llamada a OpenTDB: ${response.statusText}`);
		}

		const result = await response.json();

		if (result.response_code !== 0) {
			throw new Error(`OpenTDB API Response Code: ${result.response_code}. No se encontraron preguntas.`);
		}

		const rawQuestions = result.results;

		// Mapear el formato de OpenTDB al formato de tu interfaz Question
		return rawQuestions.map((q: any, index: number) =>
			this.mapOpenTDBQuestionToQuestion(q, index + 1)
		);
	}

	
	private base64Decode(encoded: string): string {
		
		return decodeURIComponent(
			atob(encoded).split('').map(function (c) {
				return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
			}).join('')
		);
	}

	
	private mapOpenTDBQuestionToQuestion(rawQ: any, id: number): Question {
		const incorrect = rawQ.incorrect_answers.map((a: string) => this.base64Decode(a));
		const correct = this.base64Decode(rawQ.correct_answer);

		const allOptions = [...incorrect, correct];

		// Función de mezcla (Fisher-Yates) para que la respuesta correcta no esté siempre al final
		for (let i = allOptions.length - 1; i > 0; i--) {
			const j = Math.floor(Math.random() * (i + 1));
			[allOptions[i], allOptions[j]] = [allOptions[j], allOptions[i]];
		}

		return {
			id: id,
			// La API de OpenTDB no garantiza las preguntas en español, pero la mayoría son compatibles.
			question: this.base64Decode(rawQ.question),
			options: allOptions,
			correctAnswer: correct,
			category: this.base64Decode(rawQ.category)
		};
	}


	
	private getFallbackQuestions(): Question[] {
		console.warn('Cargando preguntas de respaldo locales con imágenes.');
		const questions: Question[] = [
			{ 
				id: 1, 
				question: "¿De qué país es esta bandera?", 
				options: ["Argentina", "Uruguay", "Chile", "Paraguay"], 
				correctAnswer: "Argentina", 
				category: "Geografía",
				imageUrl: "https://flagcdn.com/w320/ar.png",
				imageType: "flag"
			},
			{ 
				id: 2, 
				question: "¿A qué país pertenece esta bandera?", 
				options: ["España", "México", "Colombia", "Italia"], 
				correctAnswer: "España", 
				category: "Geografía",
				imageUrl: "https://flagcdn.com/w320/es.png",
				imageType: "flag"
			},
			{ 
				id: 3, 
				question: "¿Qué país tiene esta bandera?", 
				options: ["Francia", "Países Bajos", "Rusia", "Reino Unido"], 
				correctAnswer: "Francia", 
				category: "Geografía",
				imageUrl: "https://flagcdn.com/w320/fr.png",
				imageType: "flag"
			},
			{ 
				id: 4, 
				question: "¿De qué país es esta bandera?", 
				options: ["Alemania", "Bélgica", "Austria", "Suiza"], 
				correctAnswer: "Alemania", 
				category: "Geografía",
				imageUrl: "https://flagcdn.com/w320/de.png",
				imageType: "flag"
			},
			{ 
				id: 5, 
				question: "¿A qué país pertenece esta bandera?", 
				options: ["Brasil", "Portugal", "México", "Colombia"], 
				correctAnswer: "Brasil", 
				category: "Geografía",
				imageUrl: "https://flagcdn.com/w320/br.png",
				imageType: "flag"
			},
			{ 
				id: 6, 
				question: "¿Qué país tiene esta bandera?", 
				options: ["Japón", "China", "Corea del Sur", "Tailandia"], 
				correctAnswer: "Japón", 
				category: "Geografía",
				imageUrl: "https://flagcdn.com/w320/jp.png",
				imageType: "flag"
			},
			{ 
				id: 7, 
				question: "¿De qué país es esta bandera?", 
				options: ["Estados Unidos", "Canadá", "Reino Unido", "Australia"], 
				correctAnswer: "Estados Unidos", 
				category: "Geografía",
				imageUrl: "https://flagcdn.com/w320/us.png",
				imageType: "flag"
			},
			{ 
				id: 8, 
				question: "¿A qué país pertenece esta bandera?", 
				options: ["Italia", "México", "Hungría", "Irlanda"], 
				correctAnswer: "Italia", 
				category: "Geografía",
				imageUrl: "https://flagcdn.com/w320/it.png",
				imageType: "flag"
			},
			{ 
				id: 9, 
				question: "¿Qué país tiene esta bandera?", 
				options: ["México", "Italia", "Irlanda", "Hungría"], 
				correctAnswer: "México", 
				category: "Geografía",
				imageUrl: "https://flagcdn.com/w320/mx.png",
				imageType: "flag"
			},
			{ 
				id: 10, 
				question: "¿De qué país es esta bandera?", 
				options: ["Canadá", "Estados Unidos", "Inglaterra", "Suiza"], 
				correctAnswer: "Canadá", 
				category: "Geografía",
				imageUrl: "https://flagcdn.com/w320/ca.png",
				imageType: "flag"
			},
		];
		return questions.slice(0, 10);
	}
}
