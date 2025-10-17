import { Injectable } from '@angular/core';


export interface QuizQuestion {
  category: string;
  question: string;
  correctAnswer: string;
  options: string[];
}

@Injectable({
  providedIn: 'root'
})
export class TriviaService {

  // trivia predefinido en ESPAÑOL
  private readonly spanishTriviaDataset: QuizQuestion[] = [
    {
      category: "Geografía",
      question: "¿Cuál es el río más largo del mundo?",
      correctAnswer: "Amazonas",
      options: ["Amazonas", "Nilo", "Yangtsé", "Misisipi"]
    },
    {
      category: "Historia",
      question: "¿En qué año llegó Cristóbal Colón a América?",
      correctAnswer: "1492",
      options: ["1492", "1501", "1488", "1512"]
    },
    {
      category: "Ciencia",
      question: "¿Cuál es el elemento químico más abundante en la corteza terrestre?",
      correctAnswer: "Oxígeno",
      options: ["Oxígeno", "Silicio", "Aluminio", "Hierro"]
    },
    {
      category: "Cine y TV",
      question: "¿Quién interpretó a Jack Dawson en la película Titanic?",
      correctAnswer: "Leonardo DiCaprio",
      options: ["Leonardo DiCaprio", "Brad Pitt", "Tom Cruise", "Johnny Depp"]
    },
    {
      category: "Deportes",
      question: "¿Cuántos jugadores tiene un equipo de fútbol en el campo?",
      correctAnswer: "11",
      options: ["11", "10", "9", "12"]
    },
    {
      category: "Literatura",
      question: "¿Quién escribió la obra 'Cien años de soledad'?",
      correctAnswer: "Gabriel García Márquez",
      options: ["Gabriel García Márquez", "Mario Vargas Llosa", "Isabel Allende", "Julio Cortázar"]
    },
    {
      category: "Música",
      question: "¿Qué instrumento toca Yo-Yo Ma?",
      correctAnswer: "Violonchelo",
      options: ["Violonchelo", "Violín", "Piano", "Flauta"]
    },
    {
      category: "Cultura General",
      question: "¿Cuál es el metal más caro del mundo?",
      correctAnswer: "Rodio",
      options: ["Rodio", "Oro", "Platino", "Paladio"]
    },
    {
      category: "Informática",
      question: "¿Qué significa la sigla HTML?",
      correctAnswer: "HyperText Markup Language",
      options: ["HyperText Markup Language", "High Tech Multi Link", "Home Tool Markup Language", "Hyperlink Text Management"]
    },
    {
      category: "Arte",
      question: "¿Quién pintó 'La noche estrellada'?",
      correctAnswer: "Vincent van Gogh",
      options: ["Vincent van Gogh", "Pablo Picasso", "Claude Monet", "Salvador Dalí"]
    }
  ];

  constructor() { }

  /**


   */
  async getQuestions(): Promise<QuizQuestion[]> {
    console.log('Obteniendo preguntas de un dataset local en español...');
    
    // Función para mezclar el array (Fisher-Yates shuffle)
    const shuffleArray = (array: any[]) => {
      for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
      }
    };


    const questionsCopy = [...this.spanishTriviaDataset];
    
    // Mezclar las preguntas
    shuffleArray(questionsCopy);

  
    const finalQuestions = questionsCopy.map(q => {
      const allOptions = [q.correctAnswer, ...q.options.filter(opt => opt !== q.correctAnswer)];
      
      // Mezclar las opciones de esta pregunta
      shuffleArray(allOptions);

      return {
        ...q,
        options: allOptions
      };
    }).slice(0, 10); 

    return new Promise(resolve => {
      setTimeout(() => resolve(finalQuestions), 500); 
    });
  }

}
