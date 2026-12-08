import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="container py-3">
      <div class="card p-4" *ngIf="authService.currentUser$ | async as user">
        <h2 class="mb-3">👤 User Profile</h2>
        <p><strong>Full Name:</strong> {{ user.full_name }}</p>
        <p><strong>Email:</strong> {{ user.email }}</p>
        <p><strong>Phone:</strong> {{ user.phone }}</p>
        <button class="btn btn-outline-danger mt-2" (click)="authService.logout()">Logout</button>
      </div>
    </div>
  `,
})
export class ProfileComponent {
  authService = inject(AuthService);
}
