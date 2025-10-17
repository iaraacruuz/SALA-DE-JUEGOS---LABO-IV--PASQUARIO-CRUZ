import { Injectable } from '@angular/core';
import { Router, UrlTree } from '@angular/router';
import { supabase } from './supabase-client';

@Injectable({ providedIn: 'root' })
export class AuthGuard {
  constructor(private router: Router) {}

  async canActivate(): Promise<boolean | UrlTree> {
    const { data } = await supabase.auth.getSession();

    if (data.session) {
      return true; // ✅ hay sesión activa
    } else {
      return this.router.parseUrl('/login'); // 🚀 si no, redirige a /login
    }
  }
}
