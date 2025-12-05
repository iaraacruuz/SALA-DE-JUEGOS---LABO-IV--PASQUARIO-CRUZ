import { Component, ChangeDetectorRef } from '@angular/core';
import { Router, NavigationEnd } from '@angular/router';
import { supabase } from './services/supabase-client';
import { CommonModule } from '@angular/common';
import { RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';
import { IonicModule } from '@ionic/angular';DOMMatrixReadOnly
import { filter } from 'rxjs/operators';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterOutlet, IonicModule],
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css']
})
export class AppComponent {
  isLoggedIn = false;
  showNavbar = false;

  constructor(private router: Router, private cdr: ChangeDetectorRef) {
    supabase.auth.getSession().then(({ data }) => {
      this.isLoggedIn = !!data.session;
      this.cdr.detectChanges();
    });

    supabase.auth.onAuthStateChange((_event, session) => {
      this.isLoggedIn = !!session;
      this.cdr.detectChanges();
    });

    this.router.events
      .pipe(filter(event => event instanceof NavigationEnd))
      .subscribe((event: any) => {
        const hiddenRoutes = ['/login', '/register'];
        this.showNavbar = !hiddenRoutes.includes(event.urlAfterRedirects);
        this.cdr.detectChanges();
      });
  }

  async logout() {
    await supabase.auth.signOut();
    this.isLoggedIn = false;
    this.router.navigate(['/login']);
  }
}
