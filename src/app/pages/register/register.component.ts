import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { supabase } from '../../services/supabase-client';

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
  isLoading = false;

  constructor(private router: Router) {}

  async register() {
    this.error = '';
    this.success = '';

    if (!this.email || !this.password) {
      this.error = 'Completa todos los campos.';
      return;
    }

    this.isLoading = true;

    try {
      // Usamos 'emailRedirectTo: undefined' para desactivar el flujo de confirmación por email
      // y forzar el inicio de sesión inmediato después del registro (si la configuración de Supabase lo permite).
      const { data, error } = await supabase.auth.signUp({
        email: this.email,
        password: this.password,
        options: {
          emailRedirectTo: undefined // Esto evita el envío de correo de confirmación
        }
      });

      if (error) {
        if (error.message.includes('already registered')) {
          this.error = '⚠️ ¡Ese correo ya se encuentra registrado! Intenta iniciar sesión.';
        } else {
          this.error = `Error al registrar: ${error.message}`;
        }
      } else if (data.user) {
        // Registro exitoso y usuario logueado. Redirigimos al Home.
        this.success = 'Cuenta creada exitosamente. Redirigiendo...';
        
        // La redirección al home ocurre inmediatamente después del registro.
        setTimeout(() => this.router.navigate(['/home'], { replaceUrl: true }), 1000); 
        
      } else {
        // Este caso ocurre si el servidor de Supabase aún está forzando la confirmación
        // a pesar de la opción 'emailRedirectTo'. Si esto sucede, hay que revisar 
        // la configuración de seguridad de Supabase.
        this.success = 'Registro exitoso. (Aún podría requerir confirmación. Revisa tu correo).';
      }
    } catch (err) {
      console.error('Error inesperado de red:', err);
      this.error = 'Error de conexión. Intenta nuevamente.';
    } finally {
        this.isLoading = false;
    }
  }

  goLogin() {
    this.router.navigate(['/login']);
  }
}
