import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Trip, TripService } from '../../core/services/trip.service';

@Component({
  selector: 'app-my-trips',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="container-fluid py-3">
      <div class="d-flex justify-content-between align-items-center mb-3">
        <h2 class="mb-0">My Trips</h2>
        <div class="d-flex gap-2">
          <a routerLink="/manual-planner" class="btn btn-primary btn-sm">+ Manual Trip</a>
          <a routerLink="/ai-chatbot" class="btn btn-success btn-sm">+ AI Chatbot Trip</a>
        </div>
      </div>

      <div class="card p-3 mb-3">
        <div class="row g-2">
          <div class="col-md-4">
            <input type="text" class="form-control" [(ngModel)]="searchDestination" (ngModelChange)="applyFilters()" placeholder="Search by destination..." />
          </div>
          <div class="col-md-3">
            <select class="form-select" [(ngModel)]="filterStatus" (ngModelChange)="applyFilters()">
              <option value="">All Statuses</option>
              <option value="UPCOMING">Upcoming</option>
              <option value="COMPLETED">Completed</option>
            </select>
          </div>
          <div class="col-md-3">
            <select class="form-select" [(ngModel)]="filterMethod" (ngModelChange)="applyFilters()">
              <option value="">All Methods</option>
              <option value="MANUAL">MANUAL</option>
              <option value="CHATBOT">CHATBOT</option>
            </select>
          </div>
          <div class="col-md-2">
            <button class="btn btn-outline-secondary w-100" (click)="resetFilters()">Reset</button>
          </div>
        </div>
      </div>

      <div class="card p-3">
        <div *ngIf="loading" class="text-muted">Loading trips...</div>
        <div *ngIf="!loading && filteredTrips.length === 0" class="text-muted text-center py-4">
          No trips match your filters.
        </div>

        <div class="table-responsive" *ngIf="filteredTrips.length > 0">
          <table class="table table-hover align-middle mb-0">
            <thead>
              <tr>
                <th>Trip Title</th>
                <th>Destination</th>
                <th>Start Date</th>
                <th>End Date</th>
                <th>Duration</th>
                <th>Budget</th>
                <th>Method</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let t of filteredTrips">
                <td>{{ t.title }}</td>
                <td>{{ t.destination }}</td>
                <td>{{ t.start_date | date:'mediumDate' }}</td>
                <td>{{ t.end_date | date:'mediumDate' }}</td>
                <td>{{ t.duration }} Days</td>
                <td>₹{{ t.budget }}</td>
                <td><span class="badge bg-info text-dark">{{ t.planning_method }}</span></td>
                <td><span class="badge bg-secondary">{{ t.status }}</span></td>
                <td>
                  <div class="d-flex gap-1">
                    <a [routerLink]="['/itinerary', t.id]" class="btn btn-sm btn-outline-primary">View / Edit</a>
                    <button class="btn btn-sm btn-outline-danger" (click)="deleteTrip(t.id!)">Delete</button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `,
})
export class MyTripsComponent implements OnInit {
  private tripService = inject(TripService);

  trips: Trip[] = [];
  filteredTrips: Trip[] = [];
  loading = true;

  searchDestination = '';
  filterStatus = '';
  filterMethod = '';

  ngOnInit(): void {
    this.loadTrips();
  }

  loadTrips(): void {
    this.loading = true;
    this.tripService.getTrips().subscribe({
      next: (res) => {
        this.trips = res.trips || [];
        this.applyFilters();
        this.loading = false;
      },
      error: () => (this.loading = false),
    });
  }

  applyFilters(): void {
    this.filteredTrips = this.trips.filter((t) => {
      const matchDest =
        !this.searchDestination ||
        t.destination.toLowerCase().includes(this.searchDestination.toLowerCase());
      const matchStatus = !this.filterStatus || t.status === this.filterStatus;
      const matchMethod = !this.filterMethod || t.planning_method === this.filterMethod;
      return matchDest && matchStatus && matchMethod;
    });
  }

  resetFilters(): void {
    this.searchDestination = '';
    this.filterStatus = '';
    this.filterMethod = '';
    this.applyFilters();
  }

  deleteTrip(id: number): void {
    if (!confirm('Delete this trip?')) return;
    this.tripService.deleteTrip(id).subscribe({
      next: () => {
        this.trips = this.trips.filter((t) => t.id !== id);
        this.applyFilters();
      },
    });
  }
}
