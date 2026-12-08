import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminService } from '../../core/services/admin.service';

@Component({
  selector: 'app-admin-profile',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="container-fluid">
      <h2 class="mb-3">Admin Profile</h2>

      <div *ngIf="message" class="alert alert-success">{{ message }}</div>
      <div *ngIf="errorMessage" class="alert alert-danger">{{ errorMessage }}</div>

      <div class="card p-4" *ngIf="admin">
        <div class="mb-3">
          <span class="badge bg-danger">Role: {{ admin.role }}</span>
          <small class="text-muted ms-2">Created: {{ admin.created_at | date:'medium' }} | Last Login: {{ admin.last_login | date:'medium' }}</small>
        </div>

        <div class="mb-3">
          <label class="form-label">Full Name</label>
          <input class="form-control" [(ngModel)]="admin.full_name" />
        </div>
        <div class="mb-3">
          <label class="form-label">Email</label>
          <input class="form-control" [(ngModel)]="admin.email" />
        </div>
        <button class="btn btn-primary" (click)="save()">Save Profile</button>
      </div>
    </div>
  `,
})
export class AdminProfileComponent implements OnInit {
  private adminService = inject(AdminService);
  admin: any = null;
  message = '';
  errorMessage = '';

  ngOnInit(): void {
    this.adminService.getAdminProfile().subscribe({
      next: (res) => (this.admin = res.admin),
    });
  }

  save(): void {
    this.message = '';
    this.errorMessage = '';
    this.adminService.updateAdminProfile({ full_name: this.admin.full_name, email: this.admin.email }).subscribe({
      next: (res) => {
        this.admin = res.admin;
        this.message = 'Admin profile updated.';
      },
      error: (err) => (this.errorMessage = err.error?.error || 'Update failed.'),
    });
  }
}
