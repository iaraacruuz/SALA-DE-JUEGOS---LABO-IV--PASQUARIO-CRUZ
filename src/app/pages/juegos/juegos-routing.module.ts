import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';

// Asegúrate de importar tus componentes aquí
import { AhorcadoComponent } from './ahorcado/ahorcado.component';
import { PreguntadosComponent } from './preguntados/preguntados.component';
import { MayorMenorComponent } from './mayor-menor/mayor-menor.component';
import { HomeComponent } from '../../pages/home/home.component';
import { CalculadoraRapidaComponent } from './calculadora-rapida/calculadora-rapida.component'; 
import { EncuestaComponent } from './encuesta/encuesta.component'; // CORRECCIÓN 2a: Importar el componente

const routes: Routes = [
  { path: 'ahorcado', component: AhorcadoComponent },
  { path: 'preguntados', component: PreguntadosComponent },
  { path: 'mayor-menor', component: MayorMenorComponent },
  { path: 'calculadora-rapida', component: CalculadoraRapidaComponent },
  { path: 'encuesta', component: EncuestaComponent }, // CORRECCIÓN 2b: Mapear la ruta
  { path: '', component: HomeComponent } 
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class JuegosRoutingModule {} // CLAVE: Debe exportar este nombre de clase
