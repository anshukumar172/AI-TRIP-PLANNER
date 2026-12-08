import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminService } from '../../core/services/admin.service';

@Component({
  selector: 'app-admin-itineraries',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="container-fluid">
      <h2 class="mb-3">Itinerary Management</h2>

      <div class="card p-3 mb-3">
        <div class="row g-2">
          <div class="col-md-9">
            <input class="form-control" [(ngModel)]="destination" (keyup.enter)="loadItineraries()" placeholder="Search itineraries by destination..." />
          </div>
          <div class="col-md-3">
            <button class="btn btn-primary w-100" (click)="loadItineraries()">Search</button>
          </div>
        </div>
      </div>

      <div *ngIf="message" class="alert alert-success">{{ message }}</div>
      <div *ngIf="errorMessage" class="alert alert-danger">{{ errorMessage }}</div>

      <div class="card p-3">
        <div class="table-responsive">
          <table class="table table-hover align-middle mb-0">
            <thead>
              <tr>
                <th>Trip ID</th>
                <th>Title</th>
                <th>Destination</th>
                <th>User</th>
                <th>Days / Activities</th>
                <th>Completeness</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let it of itineraries">
                <td>#{{ it.trip_id }}</td>
                <td>{{ it.title }}</td>
                <td>{{ it.destination }}</td>
                <td>{{ it.user_name }}<br /><small class="text-muted">{{ it.user_email }}</small></td>
                <td>{{ it.day_count }} days / {{ it.activity_count }} activities</td>
                <td>
                  <span class="badge" [class.bg-success]="it.activity_count > 0" [class.bg-warning]="it.activity_count === 0">
                    {{ it.activity_count > 0 ? 'Complete' : 'Incomplete' }}
                  </span>
                </td>
                <td>
                  <div class="d-flex gap-1">
                    <button class="btn btn-sm btn-outline-primary" (click)="viewDetails(it.trip_id)">View</button>
                    <button class="btn btn-sm btn-outline-danger" (click)="deleteItinerary(it.trip_id)">Delete</button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div class="card p-4 mt-4" *ngIf="selectedTrip">
        <div class="d-flex justify-content-between align-items-center mb-3">
          <h5 class="mb-0">Itinerary: {{ selectedTrip.title }}</h5>
          <button class="btn btn-sm btn-outline-secondary" (click)="selectedTrip = null">Close</button>
        </div>
        <div *ngFor="let day of selectedTrip.days" class="mb-3">
          <h6>Day {{ day.day_number }}</h6>
          <ul>
            <li *ngFor="let act of day.activities">
              <strong>{{ act.activity_time }}:</strong> {{ act.activity_name }} — {{ act.place_name }} (Est. ₹{{ act.estimated_cost }})
            </li>
          </ul>
        </div>
      </div>
    </div>
  `,
})
export class AdminItinerariesComponent implements OnInit {
  private adminService = inject(AdminService);

  itineraries: any[] = [];
  selectedTrip: any = null;
  destination = '';
  message = '';
  errorMessage = '';

  ngOnInit(): void {
    this.loadItineraries();
  }

  loadItineraries(): void {
    this.adminService.getItineraries(this.destination).subscribe({
      next: (res) => (this.itineraries = res.itineraries || []),
      error: (err) => (this.errorMessage = err.error?.error || 'Failed to load itineraries.'),
    });
  }

  viewDetails(tripId: number): void {
    this.adminService.getTripDetails(tripId).subscribe({
      next: (res) => (this.selectedTrip = res.trip),
    });
  }

  deleteItinerary(tripId: number): void {
    if (!confirm(`Delete itinerary days for trip #${tripId}?`)) return;
    this.adminService.deleteItinerary(tripId).subscribe({
      next: (res) => {
        this.message = res.message;
        this.loadItineraries();
      },
      error: (err) => (this.errorMessage = err.error?.error || 'Failed to delete itinerary.'),
    });
  }
}
