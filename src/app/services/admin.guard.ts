import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { SupabaseService } from './supabase.service';

// Email de usuario administrador
const ADMIN_EMAIL = 'marabelcruz@hotmail.com';

// Protege rutas que requieren privilegios de administrador
export const adminGuard: CanActivateFn = async (route, state) => {
  const supabaseService = inject(SupabaseService);
  const router = inject(Router);

  try {
    const { data: { user } } = await supabaseService.supabaseClient.auth.getUser();

    if (!user) {
      return router.createUrlTree(['/login']);
    }

    if (user.email === ADMIN_EMAIL) {
      return true;
    } else {
      alert('Acceso denegado: Se requiere perfil de Administrador.');
      
      return router.createUrlTree(['/home']);
    }

  } catch (error) {
    console.error('Error al verificar el estado de autenticación en Admin Guard:', error);
    return router.createUrlTree(['/login']);
  }
};
