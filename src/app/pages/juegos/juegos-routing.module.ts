import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';


import { PreguntadosComponent } from './preguntados/preguntados.component';
import { AhorcadoComponent } from './ahorcado/ahorcado.component'; 
import { MayorMenorComponent } from './mayor-menor/mayor-menor.component'; 
import { CalculadoraRapidaComponent } from './calculadora-rapida/calculadora-rapida.component'; 

const routes: Routes = [
  { 
    path: 'preguntados', 
    component: PreguntadosComponent 
  },
  { 
    path: 'ahorcado', 
    component: AhorcadoComponent 
  },
  { 
    path: 'mayor-menor', 
    component: MayorMenorComponent 
  },
  { 
    path: 'calculadora-rapida', 
    component: CalculadoraRapidaComponent 
  },

  { 
    path: '', 
    redirectTo: 'preguntados', 
    pathMatch: 'full' 
  }, 
];

@NgModule({

  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class JuegosRoutingModule { }
