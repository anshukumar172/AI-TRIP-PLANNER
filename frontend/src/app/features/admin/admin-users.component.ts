import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminService } from '../../core/services/admin.service';

@Component({
  selector: 'app-admin-users',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="container-fluid">
      <h2 class="mb-3">User Management</h2>

      <div class="card p-3 mb-3">
        <div class="row g-2">
          <div class="col-md-5">
            <input class="form-control" [(ngModel)]="search" (keyup.enter)="loadUsers(1)" placeholder="Search by name, email, or ID..." />
          </div>
          <div class="col-md-4">
            <select class="form-select" [(ngModel)]="filter" (ngModelChange)="loadUsers(1)">
              <option value="all">All Users</option>
              <option value="active">Active Users</option>
              <option value="inactive">Inactive / Suspended</option>
              <option value="recent">Recently Registered (7d)</option>
              <option value="with_trips">Users With Trips</option>
              <option value="without_trips">Users Without Trips</option>
            </select>
          </div>
          <div class="col-md-3">
            <button class="btn btn-primary w-100" (click)="loadUsers(1)">Search</button>
          </div>
        </div>
      </div>

      <div *ngIf="message" class="alert alert-success">{{ message }}</div>
      <div *ngIf="errorMessage" class="alert alert-danger">{{ errorMessage }}</div>

      <div class="card p-3">
        <div *ngIf="loading" class="text-muted">Loading users...</div>
        <div class="table-responsive" *ngIf="!loading">
          <table class="table table-hover align-middle mb-0">
            <thead>
              <tr>
                <th>ID</th>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Status</th>
                <th>Trips</th>
                <th>Last Login</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let u of users">
                <td>#{{ u.id }}</td>
                <td>{{ u.full_name }}</td>
                <td>{{ u.email }}</td>
                <td><span class="badge" [class.bg-danger]="u.role === 'ADMIN'" [class.bg-secondary]="u.role !== 'ADMIN'">{{ u.role }}</span></td>
                <td><span class="badge" [class.bg-success]="u.status === 'ACTIVE'" [class.bg-warning]="u.status !== 'ACTIVE'">{{ u.status }}</span></td>
                <td>{{ u.trip_count }}</td>
                <td>{{ u.last_login ? (u.last_login | date:'short') : 'Never' }}</td>
                <td>
                  <div class="d-flex gap-1 flex-wrap">
                    <button class="btn btn-sm btn-outline-primary" (click)="viewUser(u.id)">View</button>
                    <ng-container *ngIf="u.role !== 'ADMIN'">
                      <button *ngIf="u.status !== 'ACTIVE'" class="btn btn-sm btn-outline-success" (click)="setStatus(u.id, 'ACTIVE')">Activate</button>
                      <button *ngIf="u.status === 'ACTIVE'" class="btn btn-sm btn-outline-warning" (click)="setStatus(u.id, 'SUSPENDED')">Suspend</button>
                      <button *ngIf="u.status === 'ACTIVE'" class="btn btn-sm btn-outline-secondary" (click)="setStatus(u.id, 'INACTIVE')">Deactivate</button>
                      <button class="btn btn-sm btn-outline-danger" (click)="deleteUser(u.id, u.email)">Delete</button>
                    </ng-container>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="d-flex justify-content-between align-items-center mt-3" *ngIf="total > 10">
          <span class="small text-muted">Page {{ page }} (Total: {{ total }})</span>
          <div class="d-flex gap-2">
            <button class="btn btn-sm btn-outline-secondary" [disabled]="page <= 1" (click)="loadUsers(page - 1)">Prev</button>
            <button class="btn btn-sm btn-outline-secondary" [disabled]="page * 10 >= total" (click)="loadUsers(page + 1)">Next</button>
          </div>
        </div>
      </div>

      <!-- User Details Panel -->
      <div class="card p-4 mt-4" *ngIf="selectedUser">
        <div class="d-flex justify-content-between align-items-center mb-3">
          <h5 class="mb-0">User Details: {{ selectedUser.user.full_name }}</h5>
          <button class="btn btn-sm btn-outline-secondary" (click)="selectedUser = null">Close</button>
        </div>
        <p class="mb-1"><strong>Email:</strong> {{ selectedUser.user.email }} | <strong>Phone:</strong> {{ selectedUser.user.phone }}</p>
        <p class="mb-3"><strong>Total Trips:</strong> {{ selectedUser.total_trips }} | <strong>AI Requests:</strong> {{ selectedUser.total_ai_requests }}</p>
        <h6>Trip History</h6>
        <ul class="mb-0" *ngIf="selectedUser.trips.length > 0; else noTrips">
          <li *ngFor="let t of selectedUser.trips">{{ t.title }} — {{ t.destination }} ({{ t.status }})</li>
        </ul>
        <ng-template #noTrips><p class="text-muted small mb-0">No trips created.</p></ng-template>
      </div>
    </div>
  `,
})
export class AdminUsersComponent implements OnInit {
  private adminService = inject(AdminService);

  users: any[] = [];
  selectedUser: any = null;
  search = '';
  filter = 'all';
  page = 1;
  total = 0;
  loading = true;
  message = '';
  errorMessage = '';

  ngOnInit(): void {
    this.loadUsers(1);
  }

  loadUsers(page: number): void {
    this.page = page;
    this.loading = true;
    this.adminService.getUsers(this.search, this.filter, this.page, 10).subscribe({
      next: (res) => {
        this.users = res.users || [];
        this.total = res.total || 0;
        this.loading = false;
      },
      error: (err) => {
        this.loading = false;
        this.errorMessage = err.error?.error || 'Failed to load users.';
      },
    });
  }

  viewUser(id: number): void {
    this.adminService.getUserDetails(id).subscribe({
      next: (res) => (this.selectedUser = res),
      error: (err) => (this.errorMessage = err.error?.error || 'Failed to load user details.'),
    });
  }

  setStatus(id: number, status: 'ACTIVE' | 'INACTIVE' | 'SUSPENDED'): void {
    this.message = '';
    this.errorMessage = '';
    this.adminService.updateUserStatus(id, status).subscribe({
      next: (res) => {
        this.message = res.message;
        this.loadUsers(this.page);
      },
      error: (err) => (this.errorMessage = err.error?.error || 'Failed to update status.'),
    });
  }

  deleteUser(id: number, email: string): void {
    if (!confirm(`Delete user ${email}? This is a soft delete.`)) return;
    this.adminService.deleteUser(id).subscribe({
      next: (res) => {
        this.message = res.message;
        this.loadUsers(this.page);
      },
      error: (err) => (this.errorMessage = err.error?.error || 'Failed to delete user.'),
    });
  }
}
