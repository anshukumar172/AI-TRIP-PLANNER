import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminService } from '../../core/services/admin.service';

@Component({
  selector: 'app-admin-trips',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="container-fluid">
      <h2 class="mb-3">Trip Management</h2>

      <div class="card p-3 mb-3">
        <div class="row g-2">
          <div class="col-md-3">
            <input class="form-control" [(ngModel)]="destination" (keyup.enter)="loadTrips(1)" placeholder="Search destination..." />
          </div>
          <div class="col-md-3">
            <input class="form-control" [(ngModel)]="userFilter" (keyup.enter)="loadTrips(1)" placeholder="Search user name/email..." />
          </div>
          <div class="col-md-2">
            <select class="form-select" [(ngModel)]="status" (ngModelChange)="loadTrips(1)">
              <option value="">All Statuses</option>
              <option value="UPCOMING">UPCOMING</option>
              <option value="COMPLETED">COMPLETED</option>
              <option value="CANCELLED">CANCELLED</option>
            </select>
          </div>
          <div class="col-md-2">
            <select class="form-select" [(ngModel)]="sort" (ngModelChange)="loadTrips(1)">
              <option value="desc">Newest First</option>
              <option value="asc">Oldest First</option>
            </select>
          </div>
          <div class="col-md-2">
            <button class="btn btn-primary w-100" (click)="loadTrips(1)">Filter</button>
          </div>
        </div>
      </div>

      <div *ngIf="message" class="alert alert-success">{{ message }}</div>
      <div *ngIf="errorMessage" class="alert alert-danger">{{ errorMessage }}</div>

      <div class="card p-3">
        <div *ngIf="loading" class="text-muted">Loading trips...</div>
        <div class="table-responsive" *ngIf="!loading">
          <table class="table table-hover align-middle mb-0">
            <thead>
              <tr>
                <th>ID</th>
                <th>User</th>
                <th>Destination</th>
                <th>Dates</th>
                <th>Travellers</th>
                <th>Budget</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let t of trips">
                <td>#{{ t.id }}</td>
                <td>{{ t.user_name }}<br /><small class="text-muted">{{ t.user_email }}</small></td>
                <td>{{ t.destination }}</td>
                <td>{{ t.start_date | date:'mediumDate' }} - {{ t.end_date | date:'mediumDate' }} ({{ t.duration }}d)</td>
                <td>{{ t.travellers }}</td>
                <td>₹{{ t.budget }}</td>
                <td><span class="badge bg-secondary">{{ t.status }}</span></td>
                <td>
                  <div class="d-flex gap-1">
                    <button class="btn btn-sm btn-outline-primary" (click)="viewTrip(t.id)">View</button>
                    <button class="btn btn-sm btn-outline-danger" (click)="deleteTrip(t.id)">Delete</button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="d-flex justify-content-between align-items-center mt-3" *ngIf="total > 10">
          <span class="small text-muted">Page {{ page }} (Total: {{ total }})</span>
          <div class="d-flex gap-2">
            <button class="btn btn-sm btn-outline-secondary" [disabled]="page <= 1" (click)="loadTrips(page - 1)">Prev</button>
            <button class="btn btn-sm btn-outline-secondary" [disabled]="page * 10 >= total" (click)="loadTrips(page + 1)">Next</button>
          </div>
        </div>
      </div>

      <div class="card p-4 mt-4" *ngIf="selectedTrip">
        <div class="d-flex justify-content-between align-items-center mb-3">
          <h5 class="mb-0">{{ selectedTrip.title }} ({{ selectedTrip.destination }})</h5>
          <button class="btn btn-sm btn-outline-secondary" (click)="selectedTrip = null">Close</button>
        </div>
        <p class="small text-muted">Owner: {{ selectedTrip.user_name }} ({{ selectedTrip.user_email }})</p>
        <div *ngFor="let day of selectedTrip.days" class="mb-2">
          <strong>Day {{ day.day_number }}:</strong>
          <ul class="mb-1">
            <li *ngFor="let act of day.activities">{{ act.activity_time }} — {{ act.activity_name }} ({{ act.place_name }})</li>
          </ul>
        </div>
      </div>
    </div>
  `,
})
export class AdminTripsComponent implements OnInit {
  private adminService = inject(AdminService);

  trips: any[] = [];
  selectedTrip: any = null;
  destination = '';
  userFilter = '';
  status = '';
  sort = 'desc';
  page = 1;
  total = 0;
  loading = true;
  message = '';
  errorMessage = '';

  ngOnInit(): void {
    this.loadTrips(1);
  }

  loadTrips(page: number): void {
    this.page = page;
    this.loading = true;
    this.adminService
      .getTrips({
        destination: this.destination,
        user: this.userFilter,
        status: this.status,
        sort: this.sort,
        page: this.page,
        limit: 10,
      })
      .subscribe({
        next: (res) => {
          this.trips = res.trips || [];
          this.total = res.total || 0;
          this.loading = false;
        },
        error: (err) => {
          this.loading = false;
          this.errorMessage = err.error?.error || 'Failed to load trips.';
        },
      });
  }

  viewTrip(id: number): void {
    this.adminService.getTripDetails(id).subscribe({
      next: (res) => (this.selectedTrip = res.trip),
    });
  }

  deleteTrip(id: number): void {
    if (!confirm(`Delete trip #${id}?`)) return;
    this.adminService.deleteTrip(id).subscribe({
      next: (res) => {
        this.message = res.message;
        this.loadTrips(this.page);
      },
      error: (err) => (this.errorMessage = err.error?.error || 'Failed to delete trip.'),
    });
  }
}
