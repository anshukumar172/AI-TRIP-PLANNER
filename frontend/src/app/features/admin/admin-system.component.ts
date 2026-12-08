import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AdminService } from '../../core/services/admin.service';

@Component({
  selector: 'app-admin-system',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="container-fluid">
      <div class="d-flex justify-content-between align-items-center mb-3">
        <h2 class="mb-0">System Monitoring</h2>
        <button class="btn btn-outline-primary btn-sm" (click)="refresh()">🔄 Refresh</button>
      </div>

      <div class="row g-3 mb-4" *ngIf="health">
        <div class="col-md-3"><div class="card p-3"><small class="text-muted">Backend API</small><h5 class="text-success mb-0">{{ health.backend_status }}</h5></div></div>
        <div class="col-md-3"><div class="card p-3"><small class="text-muted">MySQL Database</small><h5 [class.text-success]="health.database_status === 'CONNECTED'" [class.text-danger]="health.database_status !== 'CONNECTED'" class="mb-0">{{ health.database_status }}</h5></div></div>
        <div class="col-md-3"><div class="card p-3"><small class="text-muted">Groq AI Integration</small><h5 class="mb-0">{{ health.groq_configured ? 'CONFIGURED' : 'MISSING KEY' }}</h5><small class="text-muted">{{ health.configured_model }}</small></div></div>
        <div class="col-md-3"><div class="card p-3"><small class="text-muted">Uptime / Avg AI Latency</small><h5 class="mb-0">{{ health.uptime_seconds }}s / {{ health.avg_ai_response_ms }}ms</h5></div></div>
      </div>

      <div class="card p-3">
        <h6 class="mb-3">Recent Failed AI Requests</h6>
        <div *ngIf="errors.length === 0" class="text-muted small">No recent AI errors.</div>
        <table class="table table-sm mb-0" *ngIf="errors.length > 0">
          <thead><tr><th>ID</th><th>Endpoint</th><th>Model</th><th>Error Category</th><th>Latency</th><th>Time</th></tr></thead>
          <tbody>
            <tr *ngFor="let e of errors">
              <td>#{{ e.id }}</td>
              <td>{{ e.endpoint_type }}</td>
              <td>{{ e.model }}</td>
              <td class="text-danger">{{ e.error_category }}</td>
              <td>{{ e.response_time_ms }} ms</td>
              <td>{{ e.created_at | date:'short' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  `,
})
export class AdminSystemComponent implements OnInit {
  private adminService = inject(AdminService);
  health: any = null;
  errors: any[] = [];

  ngOnInit(): void {
    this.refresh();
  }

  refresh(): void {
    this.adminService.getSystemHealth().subscribe({ next: (res) => (this.health = res) });
    this.adminService.getSystemErrors().subscribe({ next: (res) => (this.errors = res.failed_ai_requests || []) });
  }
}
