// src/app/pages/juegos/juegos.module.ts

import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { HttpClientModule } from '@angular/common/http';
import { JuegosRoutingModule } from './juegos-routing.module';

// Importar componentes
import { AhorcadoComponent } from './ahorcado/ahorcado.component';
import { PreguntadosComponent } from './preguntados/preguntados.component';
import { MayorMenorComponent } from './mayor-menor/mayor-menor.component';
import { CalculadoraRapidaComponent } from './calculadora-rapida/calculadora-rapida.component';
import { EncuestaComponent } from './encuesta/encuesta.component';

// Importar componentes compartidos
import { ConfirmationModalComponent } from '../../shared/confirmation-modal/confirmation-modal.component';

// Importar servicios
import { CountriesService } from '../../services/countries.service';

@NgModule({
  declarations: [
    AhorcadoComponent,
    PreguntadosComponent,
    MayorMenorComponent,
    CalculadoraRapidaComponent,
    EncuestaComponent
  ],
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    RouterModule,
    HttpClientModule,
    JuegosRoutingModule,
    ConfirmationModalComponent
  ],
  providers: [
    CountriesService
  ]
})
export class JuegosModule {}
