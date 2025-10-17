import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Routes } from '@angular/router';
import { ChatRoomComponent } from './chat-room/chat-room.component';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';



const routes: Routes = [
  { path: '', component: ChatRoomComponent } // Esto asegura que /chat muestre el ChatRoomComponent
];

@NgModule({
  imports: [
    CommonModule,
    RouterModule.forChild(routes),
    ReactiveFormsModule,
    FormsModule,
    ChatRoomComponent // 🟢 Se importa el componente standalone
  ],
  declarations:[] // 🟢 ESTO DEBE ESTAR VACÍO O ELIMINADO para componentes standalone
})
export class ChatModule {

}
