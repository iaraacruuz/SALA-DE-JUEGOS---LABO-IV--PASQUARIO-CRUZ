import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { JuegosRoutingModule } from './juegos-routing.module';
import { AhorcadoComponent } from './ahorcado/ahorcado.component'; 
import { MayorMenorComponent } from './mayor-menor/mayor-menor.component'; 
import { PreguntadosComponent } from './preguntados/preguntados.component'; 
import { CalculadoraRapidaComponent } from './calculadora-rapida/calculadora-rapida.component'; 


@NgModule({
  imports: [
    CommonModule,
    JuegosRoutingModule,
    AhorcadoComponent,
    MayorMenorComponent,
    PreguntadosComponent,
    CalculadoraRapidaComponent
  ]
})
export class JuegosModule { }
