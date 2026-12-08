import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from './core/services/auth.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="d-flex" *ngIf="showUserSidebar; else fullOutlet">
      <aside class="sidebar p-3 d-flex flex-column" style="width: 240px;">
        <h5 class="mb-4 px-2">🌍 AI Trip Planner</h5>
        <ul class="nav flex-column flex-grow-1">
          <li class="nav-item"><a class="nav-link" routerLink="/dashboard" routerLinkActive="active">📊 Dashboard</a></li>
          <li class="nav-item"><a class="nav-link" routerLink="/manual-planner" routerLinkActive="active">📝 Plan a Trip</a></li>
          <li class="nav-item"><a class="nav-link" routerLink="/ai-chatbot" routerLinkActive="active">🤖 AI Trip Planner</a></li>
          <li class="nav-item"><a class="nav-link" routerLink="/trips" routerLinkActive="active">🧳 My Trips</a></li>
          <li class="nav-item"><a class="nav-link" routerLink="/reports" routerLinkActive="active">📩 Report Issue</a></li>
          <li class="nav-item"><a class="nav-link" routerLink="/profile" routerLinkActive="active">👤 Profile</a></li>
        </ul>
        <button class="btn btn-outline-light btn-sm mt-auto" (click)="authService.logout()">🚪 Logout</button>
      </aside>

      <main class="flex-grow-1 p-3">
        <router-outlet></router-outlet>
      </main>
    </div>

    <ng-template #fullOutlet>
      <router-outlet></router-outlet>
    </ng-template>
  `,
})
export class AppComponent {
  authService = inject(AuthService);
  private router = inject(Router);

  get showUserSidebar(): boolean {
    return this.authService.isAuthenticated() && !this.router.url.startsWith('/admin');
  }
}
