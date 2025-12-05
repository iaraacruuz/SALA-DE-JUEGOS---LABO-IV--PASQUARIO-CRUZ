import { Component, inject, signal, effect, OnInit } from '@angular/core';
import { SupabaseChatService } from '../../../services/supabase-chat.service';
import { SupabaseService } from '../../../services/supabase.service';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ConfirmationModalComponent } from '../../../shared/confirmation-modal/confirmation-modal.component';

@Component({
  selector: 'app-chat-room',
  standalone: true,
  imports: [CommonModule, FormsModule, ConfirmationModalComponent],
  template: `
    <div class="chat-container">
      <div class="chat-card">
        <!-- Header del Chat -->
        <header class="chat-header">
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-2">
              <span class="text-2xl">💬</span>
              <h2 class="text-xl font-bold">Sala de Chat</h2>
            </div>
            <div class="flex items-center gap-2">
              <span class="status-indicator" [class.connected]="chatService.isConnected()" [class.disconnected]="!chatService.isConnected()"></span>
              <span class="text-sm opacity-90">{{ chatService.isConnected() ? 'Conectado' : 'Desconectado' }}</span>
            </div>
          </div>
        </header>

        <!-- Modal de Confirmación -->
        <app-confirmation-modal
          [isVisible]="showExitModal"
          [title]="'¿Salir del chat?'"
          [message]="'¿Estás seguro que querés volver al inicio?'"
          [confirmText]="'Sí, salir'"
          [cancelText]="'Cancelar'"
          (confirm)="confirmExit()"
          (cancel)="cancelExit()">
        </app-confirmation-modal>

        <!-- Área de Mensajes -->
        <div #messageList class="message-list">
          @for (message of chatService.messages(); track message.id) {
            <div 
              class="message-wrapper"
              [class.message-mine]="message.user_id === currentUserId()"
              [class.message-other]="message.user_id !== currentUserId()"
            >
              <div class="message-bubble">
                <div class="message-header">
                  <strong class="message-user">{{ message.user_email }}</strong>
                  <span class="message-time">{{ formatDate(message.created_at) }}</span>
                </div>
                <p class="message-content">{{ message.message }}</p>
              </div>
            </div>
          }
          @empty {
            <div class="empty-state">
              <span class="text-6xl mb-3">💤</span>
              <p class="text-gray-500">No hay mensajes todavía</p>
              <p class="text-gray-400 text-sm">¡Sé el primero en escribir!</p>
            </div>
          }
        </div>

        <!-- Footer: Input de Mensajes -->
        <footer class="chat-footer">
          <div class="input-container">
            <button
              (click)="goToHome()"
              class="back-button"
              title="Volver a Home"
            >
              ← Volver
            </button>
            <input
              type="text"
              [(ngModel)]="newChatMessage"
              placeholder="Escribe tu mensaje..."
              (keydown.enter)="sendMessage()"
              [disabled]="!chatService.isConnected()"
              class="message-input"
            >
            <button
              (click)="sendMessage()"
              [disabled]="!chatService.isConnected() || newChatMessage.trim().length === 0"
              class="send-button"
              title="Enviar mensaje (Enter)"
            >
              <span class="text-xl">📤</span>
            </button>
          </div>
          <p *ngIf="!chatService.isConnected()" class="error-message">
            ⚠️ Sin conexión al chat
          </p>
        </footer>
      </div>
    </div>
  `,
  styles: [`
    :host {
      display: block;
      padding: 20px;
      background: linear-gradient(135deg, #d4fc79, #96e6a1);
      min-height: 100vh;
    }

    .chat-container {
      display: flex;
      justify-content: center;
      align-items: center;
      min-height: calc(100vh - 40px);
    }

    .chat-card {
      width: 100%;
      max-width: 800px;
      height: 85vh;
      background: white;
      border-radius: 20px;
      box-shadow: 0 8px 25px rgba(0, 0, 0, 0.2);
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }

    .chat-header {
      background: linear-gradient(135deg, #58cc71, #45a85a);
      color: white;
      padding: 20px 24px;
      border-bottom: 2px solid rgba(255, 255, 255, 0.2);
    }

    .status-indicator {
      width: 10px;
      height: 10px;
      border-radius: 50%;
      display: inline-block;
    }

    .status-indicator.connected {
      background-color: #10b981;
      box-shadow: 0 0 8px #10b981;
    }

    .status-indicator.disconnected {
      background-color: #ef4444;
    }

    .message-list {
      flex: 1;
      overflow-y: auto;
      padding: 24px;
      background: linear-gradient(to bottom, #f9fafb, #ffffff);
      scroll-behavior: smooth;
    }

    .message-wrapper {
      display: flex;
      margin-bottom: 16px;
      animation: fadeIn 0.3s ease-in;
    }

    @keyframes fadeIn {
      from {
        opacity: 0;
        transform: translateY(10px);
      }
      to {
        opacity: 1;
        transform: translateY(0);
      }
    }

    .message-mine {
      justify-content: flex-end;
    }

    .message-other {
      justify-content: flex-start;
    }

    .message-bubble {
      max-width: 70%;
      padding: 12px 16px;
      border-radius: 16px;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
    }

    .message-mine .message-bubble {
      background: linear-gradient(135deg, #58cc71, #45a85a);
      color: white;
      border-bottom-right-radius: 4px;
    }

    .message-other .message-bubble {
      background: #f3f4f6;
      color: #1f2937;
      border-bottom-left-radius: 4px;
    }

    .message-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 6px;
      gap: 12px;
    }

    .message-user {
      font-size: 0.75rem;
      font-weight: 600;
      opacity: 0.9;
    }

    .message-time {
      font-size: 0.65rem;
      opacity: 0.7;
      white-space: nowrap;
    }

    .message-content {
      font-size: 0.95rem;
      line-height: 1.5;
      word-wrap: break-word;
    }

    .empty-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      height: 100%;
      text-align: center;
    }

    .chat-footer {
      padding: 20px 24px;
      background: white;
      border-top: 1px solid #e5e7eb;
    }

    .input-container {
      display: flex;
      gap: 12px;
    }

    .back-button {
      padding: 14px 20px;
      background: white;
      color: #45a85a;
      border: 2px solid #96e6a1;
      border-radius: 12px;
      cursor: pointer;
      transition: all 0.2s;
      font-weight: 600;
      font-size: 0.95rem;
      white-space: nowrap;
    }

    .back-button:hover {
      background: #f0fdf4;
      border-color: #58cc71;
      transform: translateY(-2px);
      box-shadow: 0 4px 15px rgba(88, 204, 113, 0.3);
    }

    .message-input {
      flex: 1;
      padding: 14px 18px;
      border: 2px solid #e5e7eb;
      border-radius: 12px;
      font-size: 0.95rem;
      transition: all 0.2s;
    }

    .message-input:focus {
      outline: none;
      border-color: #58cc71;
      box-shadow: 0 0 0 3px rgba(88, 204, 113, 0.15);
    }

    .message-input:disabled {
      background: #f3f4f6;
      cursor: not-allowed;
    }

    .send-button {
      padding: 14px 20px;
      background: linear-gradient(135deg, #58cc71, #45a85a);
      color: white;
      border: none;
      border-radius: 12px;
      cursor: pointer;
      transition: all 0.2s;
      font-weight: 600;
    }

    .send-button:hover:not(:disabled) {
      transform: translateY(-2px);
      box-shadow: 0 8px 16px rgba(88, 204, 113, 0.4);
    }

    .send-button:active:not(:disabled) {
      transform: translateY(0);
    }

    .send-button:disabled {
      background: #d1d5db;
      cursor: not-allowed;
      opacity: 0.6;
    }

    .error-message {
      color: #ef4444;
      font-size: 0.75rem;
      margin-top: 8px;
      text-align: center;
    }

    /* Scrollbar personalizada */
    .message-list::-webkit-scrollbar {
      width: 8px;
    }

    .message-list::-webkit-scrollbar-track {
      background: #f1f1f1;
    }

    .message-list::-webkit-scrollbar-thumb {
      background: #888;
      border-radius: 4px;
    }

    .message-list::-webkit-scrollbar-thumb:hover {
      background: #555;
    }
  `]
})
export class ChatRoomComponent implements OnInit {

  chatService = inject(SupabaseChatService);
  supabaseService = inject(SupabaseService);
  router = inject(Router);

  newChatMessage: string = '';
  currentUserId = this.supabaseService.currentUserId;
  showExitModal = false;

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

  goToHome(): void {
    this.showExitModal = true;
  }

  confirmExit(): void {
    this.showExitModal = false;
    this.router.navigate(['/home']);
  }

  cancelExit(): void {
    this.showExitModal = false;
  }
}