import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Trip, TripService } from '../../core/services/trip.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="container-fluid py-3">
      <div class="d-flex justify-content-between align-items-center mb-4">
        <h2 class="mb-0">Dashboard</h2>
        <div class="d-flex gap-2">
          <a routerLink="/manual-planner" class="btn btn-primary">📝 Plan Manually</a>
          <a routerLink="/ai-chatbot" class="btn btn-success">🤖 Plan with AI Chatbot</a>
        </div>
      </div>

      <div class="row g-3 mb-4">
        <div class="col-md-3">
          <div class="card p-3">
            <span class="text-muted small">Total Trips</span>
            <h3 class="mb-0">{{ trips.length }}</h3>
          </div>
        </div>
        <div class="col-md-3">
          <div class="card p-3">
            <span class="text-muted small">Upcoming Trips</span>
            <h3 class="mb-0 text-primary">{{ upcomingCount }}</h3>
          </div>
        </div>
        <div class="col-md-3">
          <div class="card p-3">
            <span class="text-muted small">Completed Trips</span>
            <h3 class="mb-0 text-success">{{ completedCount }}</h3>
          </div>
        </div>
        <div class="col-md-3">
          <div class="card p-3">
            <span class="text-muted small">Top Destination</span>
            <h5 class="mb-0 text-truncate">{{ topDestination || 'N/A' }}</h5>
          </div>
        </div>
      </div>

      <div class="row g-4">
        <div class="col-md-6">
          <div class="card p-4 h-100">
            <h5>📝 Option 1: Plan Manually</h5>
            <p class="text-muted">Fill out a structured form with destination, dates, travellers, budget, and preferences.</p>
            <a routerLink="/manual-planner" class="btn btn-outline-primary mt-auto">Open Manual Planner</a>
          </div>
        </div>
        <div class="col-md-6">
          <div class="card p-4 h-100">
            <h5>🤖 Option 2: Plan with AI Chatbot</h5>
            <p class="text-muted">Chat naturally with our Groq AI assistant to build your personalized itinerary.</p>
            <a routerLink="/ai-chatbot" class="btn btn-outline-success mt-auto">Open AI Trip Planner</a>
          </div>
        </div>
      </div>

      <div class="card p-4 mt-4">
        <div class="d-flex justify-content-between align-items-center mb-3">
          <h5 class="mb-0">Recently Created Trips</h5>
          <a routerLink="/trips" class="btn btn-sm btn-link">View All</a>
        </div>

        <div *ngIf="loading" class="text-muted">Loading trips...</div>
        <div *ngIf="!loading && trips.length === 0" class="text-muted">
          No trips yet. Create your first trip using Manual Planner or AI Chatbot!
        </div>

        <div class="table-responsive" *ngIf="trips.length > 0">
          <table class="table table-hover align-middle mb-0">
            <thead>
              <tr>
                <th>Title</th>
                <th>Destination</th>
                <th>Dates</th>
                <th>Method</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let t of trips.slice(0, 5)">
                <td>{{ t.title }}</td>
                <td>{{ t.destination }}</td>
                <td>{{ t.start_date | date:'mediumDate' }} - {{ t.end_date | date:'mediumDate' }}</td>
                <td><span class="badge bg-info text-dark">{{ t.planning_method }}</span></td>
                <td><span class="badge bg-secondary">{{ t.status }}</span></td>
                <td><a [routerLink]="['/itinerary', t.id]" class="btn btn-sm btn-outline-primary">View</a></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `,
})
export class DashboardComponent implements OnInit {
  private tripService = inject(TripService);

  trips: Trip[] = [];
  loading = true;

  get upcomingCount(): number {
    return this.trips.filter((t) => t.status === 'UPCOMING').length;
  }

  get completedCount(): number {
    return this.trips.filter((t) => t.status === 'COMPLETED').length;
  }

  get topDestination(): string {
    return this.trips[0]?.destination || '';
  }

  ngOnInit(): void {
    this.tripService.getTrips().subscribe({
      next: (res) => {
        this.trips = res.trips || [];
        this.loading = false;
      },
      error: () => {
        this.loading = false;
      },
    });
  }
}
