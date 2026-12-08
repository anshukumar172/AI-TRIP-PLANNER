import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminService } from '../../core/services/admin.service';

@Component({
  selector: 'app-admin-overview',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="container-fluid">
      <div class="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-4">
        <h2 class="mb-0">Admin Overview</h2>
        <div class="d-flex gap-2 align-items-center flex-wrap">
          <select class="form-select form-select-sm" style="width: auto;" [(ngModel)]="range" (ngModelChange)="loadCharts()">
            <option value="today">Today</option>
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
            <option value="90d">Last 90 days</option>
            <option value="custom">Custom range</option>
          </select>
          <ng-container *ngIf="range === 'custom'">
            <input type="date" class="form-control form-control-sm" style="width: auto;" [(ngModel)]="startDate" />
            <input type="date" class="form-control form-control-sm" style="width: auto;" [(ngModel)]="endDate" />
            <button class="btn btn-sm btn-primary" (click)="loadCharts()">Apply</button>
          </ng-container>
          <button class="btn btn-sm btn-outline-secondary" (click)="loadAll()">🔄 Refresh</button>
        </div>
      </div>

      <div *ngIf="errorMessage" class="alert alert-danger">{{ errorMessage }}</div>

      <!-- 8 Statistical Cards -->
      <div class="row g-3 mb-4" *ngIf="stats">
        <div class="col-md-3" *ngFor="let card of statCards">
          <div class="card p-3 h-100">
            <span class="text-muted small">{{ card.label }}</span>
            <h3 class="mb-0 mt-1" [class]="card.color">{{ card.value }}</h3>
          </div>
        </div>
      </div>

      <!-- Charts Row -->
      <div class="row g-4 mb-4">
        <div class="col-md-6">
          <div class="card p-3 h-100">
            <div class="d-flex justify-content-between align-items-center mb-2">
              <h6 class="mb-0">User Registrations</h6>
              <select class="form-select form-select-sm" style="width: auto;" [(ngModel)]="userGroup" (ngModelChange)="loadCharts()">
                <option value="day">Daily</option>
                <option value="week">Weekly</option>
                <option value="month">Monthly</option>
              </select>
            </div>
            <div *ngIf="usersChart.length === 0" class="text-muted small py-3">No registration data in this range.</div>
            <div *ngFor="let row of usersChart" class="mb-2">
              <div class="d-flex justify-content-between small">
                <span>{{ row.period }}</span>
                <strong>{{ row.count }}</strong>
              </div>
              <div class="progress" style="height: 8px;">
                <div class="progress-bar bg-primary" [style.width.%]="getBarWidth(row.count, maxUserCount)"></div>
              </div>
            </div>
          </div>
        </div>

        <div class="col-md-6">
          <div class="card p-3 h-100">
            <div class="d-flex justify-content-between align-items-center mb-2">
              <h6 class="mb-0">Trip Generation Analytics</h6>
              <select class="form-select form-select-sm" style="width: auto;" [(ngModel)]="tripGroup" (ngModelChange)="loadCharts()">
                <option value="day">Daily</option>
                <option value="week">Weekly</option>
                <option value="month">Monthly</option>
              </select>
            </div>
            <div *ngIf="tripsChart.length === 0" class="text-muted small py-3">No trip data in this range.</div>
            <div *ngFor="let row of tripsChart" class="mb-2">
              <div class="d-flex justify-content-between small">
                <span>{{ row.period }}</span>
                <strong>{{ row.count }}</strong>
              </div>
              <div class="progress" style="height: 8px;">
                <div class="progress-bar bg-success" [style.width.%]="getBarWidth(row.count, maxTripCount)"></div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Popular Destinations & AI Usage -->
      <div class="row g-4">
        <div class="col-md-6">
          <div class="card p-3 h-100">
            <h6 class="mb-3">Popular Destinations</h6>
            <div *ngIf="destinations.length === 0" class="text-muted small">No destinations recorded yet.</div>
            <table class="table table-sm mb-0" *ngIf="destinations.length > 0">
              <thead><tr><th>Destination</th><th class="text-end">Trips</th></tr></thead>
              <tbody>
                <tr *ngFor="let d of destinations">
                  <td>{{ d.destination }}</td>
                  <td class="text-end"><span class="badge bg-info text-dark">{{ d.trip_count }}</span></td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div class="col-md-6" *ngIf="aiUsage">
          <div class="card p-3 h-100">
            <h6 class="mb-3">AI Usage Summary ({{ aiUsage.configured_model }})</h6>
            <div class="row g-2 text-center">
              <div class="col-6"><div class="p-2 bg-light rounded"><small class="text-muted">Total</small><h5>{{ aiUsage.total_requests }}</h5></div></div>
              <div class="col-6"><div class="p-2 bg-light rounded"><small class="text-muted">Success</small><h5 class="text-success">{{ aiUsage.successful_requests }}</h5></div></div>
              <div class="col-6"><div class="p-2 bg-light rounded"><small class="text-muted">Failed</small><h5 class="text-danger">{{ aiUsage.failed_requests }}</h5></div></div>
              <div class="col-6"><div class="p-2 bg-light rounded"><small class="text-muted">Error Rate</small><h5>{{ aiUsage.error_rate_percent }}%</h5></div></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class AdminOverviewComponent implements OnInit {
  private adminService = inject(AdminService);

  stats: any = null;
  usersChart: any[] = [];
  tripsChart: any[] = [];
  destinations: any[] = [];
  aiUsage: any = null;
  errorMessage = '';

  range = '30d';
  userGroup = 'day';
  tripGroup = 'day';
  startDate = '';
  endDate = '';

  get statCards() {
    if (!this.stats) return [];
    return [
      { label: 'Total Registered Users', value: this.stats.total_users, color: 'text-dark' },
      { label: 'Active Users', value: this.stats.active_users, color: 'text-success' },
      { label: 'Total Trips Created', value: this.stats.total_trips, color: 'text-primary' },
      { label: 'Total Itineraries', value: this.stats.total_itineraries, color: 'text-info' },
      { label: 'Trips Created Today', value: this.stats.trips_today, color: 'text-dark' },
      { label: 'Trips This Month', value: this.stats.trips_this_month, color: 'text-dark' },
      { label: 'Total AI Requests', value: this.stats.total_ai_requests, color: 'text-primary' },
      { label: 'Failed AI Requests', value: this.stats.failed_ai_requests, color: 'text-danger' },
    ];
  }

  get maxUserCount(): number {
    return Math.max(1, ...this.usersChart.map((x) => Number(x.count)));
  }

  get maxTripCount(): number {
    return Math.max(1, ...this.tripsChart.map((x) => Number(x.count)));
  }

  getBarWidth(val: number, max: number): number {
    return Math.min(100, Math.round((Number(val) / max) * 100));
  }

  ngOnInit(): void {
    this.loadAll();
  }

  loadAll(): void {
    this.errorMessage = '';
    this.adminService.getDashboardStats().subscribe({
      next: (res) => (this.stats = res),
      error: (err) => (this.errorMessage = err.error?.error || 'Failed to load dashboard stats.'),
    });
    this.adminService.getPopularDestinations().subscribe({
      next: (res) => (this.destinations = res.destinations || []),
    });
    this.loadCharts();
  }

  loadCharts(): void {
    this.adminService.getUsersChart(this.range, this.userGroup, this.startDate, this.endDate).subscribe({
      next: (res) => (this.usersChart = res.data || []),
    });
    this.adminService.getTripsChart(this.range, this.tripGroup, this.startDate, this.endDate).subscribe({
      next: (res) => (this.tripsChart = res.data || []),
    });
    this.adminService.getAiUsage(this.range, this.startDate, this.endDate).subscribe({
      next: (res) => (this.aiUsage = res),
    });
  }
}
