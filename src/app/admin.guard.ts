import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { SupabaseService } from './supabase.service'; // Asegúrate de que la ruta sea correcta

// ID de usuario administrador - DEBE COINCIDIR CON HomeComponent
const ADMIN_USER_ID = '8057753a-4902-4502-b85e-bde30fa58626';

/**
 * Guardian de ruta para restringir el acceso solo al usuario administrador.
 */
export const adminGuard: CanActivateFn = async (route, state) => {
  const supabaseService = inject(SupabaseService);
  const router = inject(Router);

  try {
    // Obtener la sesión actual de Supabase
    const { data: { user } } = await supabaseService.supabaseClient.auth.getUser();

    // 1. Verificar si hay un usuario autenticado
    if (!user) {
      console.log('Acceso denegado: Usuario no autenticado.');
      // Redirigir al login si no hay usuario
      return router.createUrlTree(['/login']);
    }

    // 2. Verificar si el ID del usuario coincide con el ID de administrador fijo
    if (user.id === ADMIN_USER_ID) {
      console.log('Acceso concedido: El usuario es administrador.');
      return true; // Permitir el acceso
    } else {
      // Usuario autenticado, pero no es el administrador
      console.error('Acceso denegado: Se requiere perfil de Administrador.', user.id);
      
      // Mostrar la alerta (como se ve en la consola)
      alert('Acceso denegado: Se requiere perfil de Administrador.');
      
      // Redirigir a una página segura (ej. /home)
      return router.createUrlTree(['/home']);
    }

  } catch (error) {
    console.error('Error al verificar el estado de autenticación en Admin Guard:', error);
    return router.createUrlTree(['/login']);
  }
};
