import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { AdminService } from '../../core/services/admin.service';

@Component({
  selector: 'app-admin-layout',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="d-flex min-vh-100">
      <aside class="sidebar p-3 d-flex flex-column position-sticky top-0" style="width: 260px; height: 100vh; overflow-y: auto;">
        <div class="px-2 mb-4">
          <h5 class="mb-0 text-white">🛡️ Admin Panel</h5>
          <small class="text-secondary">AI Trip Planner</small>
        </div>

        <ul class="nav flex-column flex-grow-1">
          <li class="nav-item"><a class="nav-link" routerLink="/admin/overview" routerLinkActive="active">📊 Overview</a></li>
          <li class="nav-item"><a class="nav-link" routerLink="/admin/users" routerLinkActive="active">👥 User Management</a></li>
          <li class="nav-item"><a class="nav-link" routerLink="/admin/trips" routerLinkActive="active">🧳 Trip Management</a></li>
          <li class="nav-item"><a class="nav-link" routerLink="/admin/itineraries" routerLinkActive="active">🗺️ Itinerary Management</a></li>
          <li class="nav-item"><a class="nav-link" routerLink="/admin/ai-analytics" routerLinkActive="active">🤖 AI Usage & Analytics</a></li>
          <li class="nav-item"><a class="nav-link" routerLink="/admin/reports" routerLinkActive="active">📩 Reports & Feedback</a></li>
          <li class="nav-item"><a class="nav-link" routerLink="/admin/activity-logs" routerLinkActive="active">📜 Activity Logs</a></li>
          <li class="nav-item"><a class="nav-link" routerLink="/admin/system" routerLinkActive="active">🖥️ System Monitoring</a></li>
          <li class="nav-item"><a class="nav-link" routerLink="/admin/settings" routerLinkActive="active">⚙️ Settings</a></li>
          <li class="nav-item"><a class="nav-link" routerLink="/admin/profile" routerLinkActive="active">👤 Admin Profile</a></li>
        </ul>

        <button class="btn btn-outline-danger btn-sm mt-3" (click)="logout()">🚪 Logout</button>
      </aside>

      <main class="flex-grow-1 p-4 bg-light overflow-auto">
        <router-outlet></router-outlet>
      </main>
    </div>
  `,
})
export class AdminLayoutComponent {
  private authService = inject(AuthService);
  private adminService = inject(AdminService);

  logout(): void {
    this.adminService.logoutAdmin().subscribe({
      complete: () => this.authService.logout(),
      error: () => this.authService.logout(),
    });
  }
}
