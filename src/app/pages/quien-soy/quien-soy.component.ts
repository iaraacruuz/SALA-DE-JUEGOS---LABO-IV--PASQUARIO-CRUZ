import { Component } from '@angular/core';

@Component({
  selector: 'app-quien-soy',
  standalone: true,
  template: `
    <h2>Quién Soy</h2>

    <!-- Foto -->
    <img src="assets/mi-foto.jpg" alt="Foto del alumno" width="200" style="border-radius: 10px; margin-bottom: 15px;">

    <!-- Información personal -->
    <p><strong>Nombre:</strong> Iara Zoe Pasquario Cruz</p>
    <p><strong>Carrera:</strong> Tecnicatura Universitaria en Programación</p>
    <p><strong>Legajo:</strong> 12345</p>

    <!-- Juego propio -->
    <h3>Mi Juego Propio</h3>
    <p>
      Mi juego se llama <strong>“Adivina el Número”</strong>.  
      Consiste en que la computadora elige un número al azar, y el jugador tiene que adivinarlo en la menor cantidad de intentos posible.
    </p>
    <p>
      Es un juego de lógica y práctica, ideal para poner a prueba la intuición y la paciencia del jugador.
    </p>
  `
})
export class QuienSoyComponent {}
