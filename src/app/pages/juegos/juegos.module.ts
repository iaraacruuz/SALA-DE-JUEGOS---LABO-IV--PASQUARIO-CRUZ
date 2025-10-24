// src/app/pages/juegos/juegos.module.ts

import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { JuegosRoutingModule } from './juegos-routing.module'; // La importación es correcta
import { RouterModule } from '@angular/router'; 
// ... (imports de componentes)

@NgModule({
  declarations: [
    // ... componentes
  ],
  imports: [
    CommonModule,
    JuegosRoutingModule, // Referencia al módulo de rutas
    RouterModule 
  ],
  // ...
})
export class JuegosModule {}