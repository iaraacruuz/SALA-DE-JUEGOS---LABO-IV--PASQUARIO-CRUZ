import { Component } from '@angular/core';

@Component({
  selector: 'app-error',
  standalone: true,
  template: `
    <h2>Error 404</h2>
    <p>La página que buscás no existe.</p>
  `
})
export class ErrorComponent {}
