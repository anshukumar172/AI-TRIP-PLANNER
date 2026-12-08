import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminService } from '../../core/services/admin.service';

@Component({
  selector: 'app-admin-ai-analytics',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="container-fluid">
      <div class="d-flex justify-content-between align-items-center mb-3">
        <h2 class="mb-0">AI Usage & Analytics</h2>
        <select class="form-select form-select-sm" style="width: auto;" [(ngModel)]="range" (ngModelChange)="load()">
          <option value="today">Today</option>
          <option value="7d">Last 7 days</option>
          <option value="30d">Last 30 days</option>
          <option value="90d">Last 90 days</option>
        </select>
      </div>

      <div *ngIf="data">
        <div class="row g-3 mb-4">
          <div class="col-md-3"><div class="card p-3"><small class="text-muted">Configured Model</small><h6 class="mt-1 mb-0">{{ data.configured_model }}</h6></div></div>
          <div class="col-md-3"><div class="card p-3"><small class="text-muted">Total Requests</small><h4 class="mb-0">{{ data.total_requests }}</h4></div></div>
          <div class="col-md-3"><div class="card p-3"><small class="text-muted">Success / Failed</small><h4 class="mb-0"><span class="text-success">{{ data.successful_requests }}</span> / <span class="text-danger">{{ data.failed_requests }}</span></h4></div></div>
          <div class="col-md-3"><div class="card p-3"><small class="text-muted">Avg Response Time</small><h4 class="mb-0">{{ data.avg_response_time_ms }} ms</h4></div></div>
        </div>

        <div class="row g-4">
          <div class="col-md-6">
            <div class="card p-3 h-100">
              <h6>Requests by Type</h6>
              <p class="mb-1">Manual Planner: <strong>{{ data.manual_requests }}</strong></p>
              <p class="mb-0">AI Chatbot: <strong>{{ data.chatbot_requests }}</strong></p>
            </div>
          </div>
          <div class="col-md-6">
            <div class="card p-3 h-100">
              <h6>Error Categories</h6>
              <div *ngIf="data.error_categories.length === 0" class="text-muted small">No AI errors recorded.</div>
              <ul class="mb-0" *ngIf="data.error_categories.length > 0">
                <li *ngFor="let e of data.error_categories">{{ e.category }} ({{ e.count }})</li>
              </ul>
            </div>
          </div>
        </div>

        <div class="card p-3 mt-4">
          <h6>Requests Per User</h6>
          <table class="table table-sm mb-0" *ngIf="data.requests_per_user.length > 0; else noUserAi">
            <thead><tr><th>User</th><th>Email</th><th>Requests</th></tr></thead>
            <tbody>
              <tr *ngFor="let u of data.requests_per_user">
                <td>{{ u.full_name || 'Unknown' }}</td>
                <td>{{ u.email || 'N/A' }}</td>
                <td>{{ u.request_count }}</td>
              </tr>
            </tbody>
          </table>
          <ng-template #noUserAi><p class="text-muted small mb-0">No user AI requests recorded yet.</p></ng-template>
        </div>
      </div>
    </div>
  `,
})
export class AdminAiAnalyticsComponent implements OnInit {
  private adminService = inject(AdminService);
  data: any = null;
  range = '30d';

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.adminService.getAiUsage(this.range).subscribe({
      next: (res) => (this.data = res),
    });
  }
}
