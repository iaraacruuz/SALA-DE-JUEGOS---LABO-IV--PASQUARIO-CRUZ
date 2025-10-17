import { Component } from '@angular/core';
import { Router } from '@angular/router';
// 🟢 Importamos los módulos necesarios para el template
import { FormsModule, ReactiveFormsModule } from '@angular/forms'; 
import { CommonModule } from '@angular/common';


@Component({
  selector: 'app-chat-room',
  // 🟢 Se define como Standalone
  standalone: true, 
  // 🟢 Se importan las dependencias (CommonModule para *ngFor y FormsModule para [(ngModel)])
  imports: [CommonModule, FormsModule, ReactiveFormsModule], 
  templateUrl: './chat-room.component.html',
  styleUrls: ['./chat-room.component.scss']

})
export class ChatRoomComponent {
  user: any;
  
  messages: { user: string; content: string; timestamp: Date }[] = [];
  newMessage: string = '';

  constructor(private router: Router) {
    // Simulamos que el usuario está cargado 
    this.user = { email: 'testUser@app.com' }; 
    this.messages = [
      { user: 'Admin@app.com', content: '¡Bienvenido al chat!', timestamp: new Date(Date.now() - 60000) },
      { user: 'testUser@app.com', content: '¡Hola! Probando el chat.', timestamp: new Date() },
    ];
  }

  // 🔹 Navegar al login
  goLogin() {
    this.router.navigate(['/login']);
  }

  // 🔹 Navegar al registro
  goRegister() {
    this.router.navigate(['/register']);
  }

  sendMessage() {
    if (this.newMessage.trim() === '') return;

    const message = {
      user: this.user?.email || 'Anónimo',
      content: this.newMessage,
      timestamp: new Date()
    };

    this.messages.push(message);
    this.newMessage = '';
  }
}
