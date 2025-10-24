import { Injectable, signal, WritableSignal, inject } from '@angular/core';
import { SupabaseService } from './supabase.service';


export interface ChatMessage {
  id: string;
  user_id: string;
  user_email: string;
  content: string;
  created_at: string;
}

const CHAT_TABLE = 'chat_messages';

@Injectable({
  providedIn: 'root',
})
export class SupabaseChatService {
  private supabaseService = inject(SupabaseService);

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
      }
    });
  }

  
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
      this.isConnected.set(true);
    } catch (e) {
      console.error('Error cargando mensajes iniciales:', e);
      this.isConnected.set(false);
    }
  }

 
  private subscribeToMessages() {
    const client = this.supabaseService.supabaseClient;
    const currentUserId = this.supabaseService.getCurrentUser()?.id; // Obtener el ID

    client
      .channel('chat_room')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: CHAT_TABLE },
        (payload) => {
          const newMsg = payload.new as ChatMessage;
          
        
          if (newMsg.user_id !== currentUserId) {
             this.messages.update((msgs) => [...msgs, newMsg]);
          }
        }
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          console.log('✅ Suscrito al canal de chat');
          this.isConnected.set(true);
        }
      });
  }

 
  async sendMessage(content: string): Promise<boolean> {
    const user = this.supabaseService.getCurrentUser();

    if (!content.trim()) return false;

    const messagePayload = {
      user_id: user?.id || 'anonimo',
      user_email: user?.email || 'anonimo@juego.com',
      content: content.trim(),
    };

    try {
   
      const { data, error } = await this.supabaseService.supabaseClient
        .from(CHAT_TABLE)
        .insert([messagePayload])
        .select('*'); 

      if (error) throw error;

     
      if (data && data.length > 0) {
        const newMsg = data[0] as ChatMessage;
        this.messages.update((msgs) => [...msgs, newMsg]);
      }

      return true;
    } catch (e) {
      console.error('Error al enviar el mensaje:', e);
      return false;
    }
  }
}