import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { supabase } from './../services/supabase-client';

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

 // Botones de acceso rápido
 fillTestUser() {
  this.email = 'iarazoecruz@hotmail.com';
  this.password = '123456';
  this.error = '';
  this.success = '';
 }

 fillAdminUser() {
  this.email = 'marabelcruz@hotmail.com';
  this.password = '123456';
  this.error = '';
  this.success = '';
 }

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

      

   if (data.session) {
   
    // Log del login en la tabla 'logs'
    try {
      await supabase.from('logs').insert([{
        user_id: data.user!.id,
        action: 'login',
        description: `Usuario ${data.user!.email} inició sesión`,
        metadata: { email: data.user!.email, timestamp: new Date().toISOString() }
      }]);
    } catch (logError) {
      console.error('Error al registrar log:', logError);
    }

    this.success = '¡Login exitoso!';
    setTimeout(() => {
     this.router.navigate(['/home'], { replaceUrl: true });
    }, 1200);
   } else {
        
    this.error = 'No se pudo iniciar la sesión. Verifica tu correo o la configuración de Supabase.';
   }

  } catch (err: any) {
   console.error(err);
   this.error = 'Error inesperado. Intenta nuevamente.';
  }
 }

 goRegister() {
  this.router.navigate(['/register']);
 }

}
