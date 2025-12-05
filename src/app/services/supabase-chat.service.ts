import { Injectable, signal, WritableSignal, inject } from '@angular/core';
import { SupabaseService } from './supabase.service';


export interface ChatMessage {
  id: string;
  user_id: string;
  user_email: string;
  message: string; // ✅ Columna correcta de la tabla
  created_at: string;
}

const CHAT_TABLE = 'chat_messages';

@Injectable({
  providedIn: 'root',
})
export class SupabaseChatService {
  private supabaseService = inject(SupabaseService);
  private realtimeChannel: any = null;

  // Signal para los mensajes
  public messages: WritableSignal<ChatMessage[]> = signal([]);

  // Estado de conexión
  public isConnected = signal(false);

  constructor() {
    this.supabaseService.isAuthReady.subscribe((ready) => {
      if (ready) {
        this.fetchInitialMessages();
        this.subscribeToMessages();
      } else {
        this.isConnected.set(false);
        this.messages.set([]);
        this.unsubscribeFromMessages();
      }
    });
  }

  // Carga los mensajes iniciales del chat
  private async fetchInitialMessages() {
    const client = this.supabaseService.supabaseClient;
    try {
      const { data, error } = await client
        .from(CHAT_TABLE)
        .select('*')
        .order('created_at', { ascending: true })
        .limit(50);

      if (error) throw error;
      this.messages.set(data as ChatMessage[]);
    } catch (e) {
      console.error('Error cargando mensajes iniciales:', e);
    }
  }

  // Suscribe al canal de tiempo real para recibir nuevos mensajes
  private subscribeToMessages() {
    this.unsubscribeFromMessages();

    const client = this.supabaseService.supabaseClient;

    this.realtimeChannel = client
      .channel('public:chat_messages')
      .on(
        'postgres_changes',
        { 
          event: 'INSERT', 
          schema: 'public', 
          table: CHAT_TABLE 
        },
        (payload) => {
          const newMsg = payload.new as ChatMessage;
          const exists = this.messages().some(msg => msg.id === newMsg.id);
          
          if (!exists) {
            this.messages.update((msgs) => [...msgs, newMsg]);
          }
        }
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          this.isConnected.set(true);
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          this.isConnected.set(false);
        }
      });
  }

  // Desuscribe del canal de tiempo real
  private unsubscribeFromMessages() {
    if (this.realtimeChannel) {
      this.supabaseService.supabaseClient.removeChannel(this.realtimeChannel);
      this.realtimeChannel = null;
    }
  }

  // Envía un nuevo mensaje al chat
  async sendMessage(content: string): Promise<boolean> {
    const user = this.supabaseService.getCurrentUser();

    if (!content.trim()) return false;

    const messagePayload = {
      user_id: user?.id || 'anonimo',
      user_email: user?.email || 'anonimo@juego.com',
      message: content.trim(),
    };

    try {
      const { data, error } = await this.supabaseService.supabaseClient
        .from(CHAT_TABLE)
        .insert([messagePayload])
        .select('*');

      if (error) throw error;
      return true;
    } catch (e) {
      console.error('Error al enviar mensaje:', e);
      return false;
    }
  }

  // Limpia las suscripciones
  ngOnDestroy() {
    this.unsubscribeFromMessages();
  }
}