import { Component, inject, signal, effect, OnInit } from '@angular/core';
import { SupabaseChatService } from '../../../../app/supabase-chat.service';
import { SupabaseService } from '../../../../app/supabase.service';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-chat-room',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="flex flex-col h-[80vh] max-w-lg mx-auto bg-white rounded-xl shadow-2xl overflow-hidden font-sans">
      
      <header class="bg-blue-600 text-white p-4 text-center text-xl font-semibold shadow-md">
        💬 Sala de Chat Pública
      </header>

      <div #messageList class="message-list flex-grow overflow-y-auto p-4 space-y-3 bg-gray-50">
        @for (message of chatService.messages(); track message.id) {
          <div 
            class="flex"
            [class.justify-end]="message.user_id === currentUserId()"
            [class.justify-start]="message.user_id !== currentUserId()"
          >
            <div 
              class="max-w-xs md:max-w-md p-3 rounded-xl break-words shadow-md transition-all duration-300"
              [ngClass]="{
                'bg-blue-100 text-gray-800 rounded-br-none': message.user_id !== currentUserId(),
                'bg-blue-500 text-white rounded-bl-none': message.user_id === currentUserId()
              }"
            >
              <strong class="text-xs block mb-1 opacity-75">
                {{ message.user_email }}
              </strong>
              <p class="text-sm">{{ message.content }}</p>
              <span class="text-[10px] opacity-75 mt-1 block text-right">{{ formatDate(message.created_at) }}</span>
            </div>
          </div>
        }
        @empty {
          <p class="text-gray-500 text-center p-4">No hay mensajes todavía 💤</p>
        }
      </div>

      <footer class="p-4 border-t border-gray-200 bg-white">
        <div class="flex space-x-2">
          <input
            type="text"
            [(ngModel)]="newChatMessage"
            placeholder="Escribe un mensaje..."
            (keydown.enter)="sendMessage()"
            [disabled]="!chatService.isConnected()"
            class="flex-grow p-3 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100"
          >
          <button
            (click)="sendMessage()"
            [disabled]="!chatService.isConnected() || newChatMessage.trim().length === 0"
            class="bg-blue-600 text-white p-3 rounded-lg shadow-lg hover:bg-blue-700 disabled:bg-gray-400 transition font-medium"
          >
            Enviar
          </button>
        </div>
        <p *ngIf="!chatService.isConnected()" class="text-red-500 text-xs mt-1">Conexión al chat inactiva.</p>
      </footer>
    </div>
  `,
  styles: [`
    :host {
      display: block;
      padding: 20px;
      background: linear-gradient(to bottom right, #e0f2fe, #f8fafc);
      min-height: 100vh;
    }

    .message-list {
      scroll-behavior: smooth;
    }
  `]
})
export class ChatRoomComponent implements OnInit {

  chatService = inject(SupabaseChatService);
  supabaseService = inject(SupabaseService);

  newChatMessage: string = '';
  currentUserId = this.supabaseService.currentUserId;

  constructor() {
    // Efecto que hace scroll cada vez que hay nuevos mensajes
    effect(() => {
      this.chatService.messages();
      setTimeout(() => this.scrollToBottom(), 100);
    });
  }

  ngOnInit() {}

  async sendMessage() {
    const messageContent = this.newChatMessage.trim();
    if (!messageContent) return;

    await this.chatService.sendMessage(messageContent);
    this.newChatMessage = ''; // Limpia el input
    // El scroll se encargará de hacerse automáticamente gracias al `effect`
  }

  scrollToBottom() {
    // Usamos el querySelector para encontrar el contenedor de mensajes
    const container = document.querySelector('.message-list'); 
    if (container) {
      container.scrollTop = container.scrollHeight;
    }
  }

  formatDate(dateString: string): string {
    const date = new Date(dateString);
    return date.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' });
  }
}