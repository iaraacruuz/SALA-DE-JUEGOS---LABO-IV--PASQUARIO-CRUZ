import { Injectable } from '@angular/core';
import { AngularFireAuth } from '@angular/fire/compat/auth';
import { AngularFirestore } from '@angular/fire/compat/firestore';
import { Router } from '@angular/router';
// Importa el tipo de usuario de Firebase
import firebase from 'firebase/compat/app'; 

@Injectable({
  providedIn: 'root'
})
export class AuthService {

  constructor(
    private afAuth: AngularFireAuth,
    private firestore: AngularFirestore,
    private router: Router
  ) {}

  // ************************************************************
  // NUEVO MÉTODO AÑADIDO: Expone el usuario actual
  // ************************************************************
  public async getCurrentUser(): Promise<firebase.User | null> {
    // Accedemos a la instancia privada afAuth dentro de esta clase
    return this.afAuth.currentUser;
  }
  // ************************************************************

  async login(email: string, password: string) {
    const result = await this.afAuth.signInWithEmailAndPassword(email, password);
    await this.logUser(result.user?.email || '');
    return result;
  }

  async register(email: string, password: string) {
    const result = await this.afAuth.createUserWithEmailAndPassword(email, password);
    await this.logUser(result.user?.email || '');
    return result;
  }

  async logout() {
    await this.afAuth.signOut();
    this.router.navigate(['/login']);
  }

  private async logUser(email: string) {
    return this.firestore.collection('logs').add({
      usuario: email,
      fecha: new Date()
    });
  }
}