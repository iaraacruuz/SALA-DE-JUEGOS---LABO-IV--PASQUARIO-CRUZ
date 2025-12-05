import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { 
  Auth, 
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  User
} from '@angular/fire/auth';
import { 
  Firestore,
  collection,
  addDoc,
  Timestamp
} from '@angular/fire/firestore';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private auth: Auth = inject(Auth);
  private firestore: Firestore = inject(Firestore);
  private router: Router = inject(Router);

  /**
   * Obtiene el usuario actualmente autenticado
   */
  public getCurrentUser(): User | null {
    return this.auth.currentUser;
  }

  /**
   * Inicia sesión con email y contraseña
   */
  async login(email: string, password: string) {
    const result = await signInWithEmailAndPassword(this.auth, email, password);
    await this.logUser(result.user?.email || '');
    return result;
  }

  /**
   * Registra un nuevo usuario
   */
  async register(email: string, password: string) {
    const result = await createUserWithEmailAndPassword(this.auth, email, password);
    await this.logUser(result.user?.email || '');
    return result;
  }

  /**
   * Cierra la sesión del usuario
   */
  async logout() {
    await signOut(this.auth);
    this.router.navigate(['/login']);
  }

  /**
   * Registra la actividad del usuario en Firestore
   */
  private async logUser(email: string) {
    const logsRef = collection(this.firestore, 'logs');
    return addDoc(logsRef, {
      usuario: email,
      fecha: Timestamp.now()
    });
  }
}
