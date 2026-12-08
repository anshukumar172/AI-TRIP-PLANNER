import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminService } from '../../core/services/admin.service';

@Component({
  selector: 'app-admin-settings',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="container-fluid">
      <h2 class="mb-3">Admin Settings</h2>

      <div *ngIf="message" class="alert alert-success">{{ message }}</div>
      <div *ngIf="errorMessage" class="alert alert-danger">{{ errorMessage }}</div>

      <div class="row g-4">
        <div class="col-md-6">
          <div class="card p-4">
            <h5>Application Configuration</h5>
            <div *ngIf="config">
              <p class="mb-1"><strong>Configured AI Model:</strong> {{ config.groq_model }}</p>
              <p class="mb-1"><strong>Groq API Key Status:</strong> {{ config.groq_key_configured ? 'Configured (Hidden)' : 'Not Configured' }}</p>
              <p class="mb-0"><strong>Environment:</strong> {{ config.environment }}</p>
            </div>
          </div>
        </div>

        <div class="col-md-6">
          <div class="card p-4">
            <h5>Change Admin Password</h5>
            <div class="mb-2">
              <label class="form-label">Current Password</label>
              <input type="password" class="form-control" [(ngModel)]="currentPassword" />
            </div>
            <div class="mb-3">
              <label class="form-label">New Password (min 8 chars)</label>
              <input type="password" class="form-control" [(ngModel)]="newPassword" />
            </div>
            <button class="btn btn-primary" (click)="changePassword()">Update Password</button>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class AdminSettingsComponent implements OnInit {
  private adminService = inject(AdminService);
  config: any = null;
  currentPassword = '';
  newPassword = '';
  message = '';
  errorMessage = '';

  ngOnInit(): void {
    this.adminService.getAdminProfile().subscribe({
      next: (res) => (this.config = res.config),
    });
  }

  changePassword(): void {
    this.message = '';
    this.errorMessage = '';
    this.adminService
      .changePassword({ current_password: this.currentPassword, new_password: this.newPassword })
      .subscribe({
        next: (res) => {
          this.message = res.message;
          this.currentPassword = '';
          this.newPassword = '';
        },
        error: (err) => (this.errorMessage = err.error?.error || 'Password update failed.'),
      });
  }
}
