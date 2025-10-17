import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { supabase } from './../supabase-client';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule, CommonModule],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css']
})
export class LoginComponent {
  email = '';
  password = '';
  error = '';
  success = '';

  constructor(private router: Router) {}

  async login() {
    this.error = '';
    this.success = '';

    if (!this.email || !this.password) {
      this.error = 'Por favor completá todos los campos.';
      return;
    }

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: this.email,
        password: this.password
      });

      if (error) {
        this.error = error.message;
        return;
      }

      if (data.user) {
        // Log del login
        await supabase.from('log').insert([
          { usuario: data.user.email, fecha: new Date().toISOString() }
        ]);

        this.success = '¡Login exitoso!';
        setTimeout(() => {
          this.router.navigate(['/home'], { replaceUrl: true });
        }, 1200);
      } else {
        this.error = 'Tu cuenta no fue confirmada. Revisá tu correo.';
      }

    } catch (err: any) {
      console.error(err);
      this.error = 'Error inesperado. Intenta nuevamente.';
    }
  }

  goRegister() {
    this.router.navigate(['/register']);
  }

  quickLogin(email: string, pass: string) {
    this.email = email;
    this.password = pass;
  }
}
