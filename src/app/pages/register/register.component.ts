import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { supabase } from '../../supabase-client';

// Nota: Eliminé la importación 'IonButton' ya que no se usa y podría causar errores si no usas Ionic.

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [FormsModule, CommonModule],
  templateUrl: './register.component.html',
  styleUrls: ['./register.component.css']
})
export class RegisterComponent {
  email = '';
  password = '';
  error = '';
  success = '';
  isLoading = false; // Agregamos un estado de carga para mejor UX

  constructor(private router: Router) {}

  async register() {
    this.error = '';
    this.success = '';

    if (!this.email || !this.password) {
      this.error = 'Completa todos los campos.';
      return;
    }

    this.isLoading = true; // Iniciamos carga

    try {
      // 1. Intentamos crear el usuario. Supabase por defecto loguea al usuario 
      //    automáticamente después de un registro exitoso (si no requiere confirmación por email).
      const { data, error } = await supabase.auth.signUp({
        email: this.email,
        password: this.password
      });

      if (error) {
        // 2. Manejo de errores (incluido el de 'ya registrado')
        if (error.message.includes('already registered')) {
          this.error = '⚠️ ¡Ese correo ya se encuentra registrado! Intenta iniciar sesión.';
        } else {
          // Otros errores de Supabase
          this.error = `Error al registrar: ${error.message}`;
        }
      } else if (data.user) {
        // 3. Registro exitoso y usuario logueado. Redirigimos al Home.
        this.success = 'Cuenta creada exitosamente. Redirigiendo...';
        // Usamos un pequeño retraso para que el usuario vea el mensaje de éxito
        setTimeout(() => this.router.navigate(['/home']), 1000); 
      } else {
        // Caso: Registro exitoso pero requiere confirmación por email
        this.success = 'Registro exitoso. Revisa tu correo electrónico para confirmar tu cuenta.';
      }
    } catch (err) {
      console.error('Error inesperado de red:', err);
      this.error = 'Error de conexión. Intenta nuevamente.';
    } finally {
        this.isLoading = false; // Finalizamos carga
    }
  }

  goLogin() {
    this.router.navigate(['/login']);
  }
}
