import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminService } from '../../core/services/admin.service';

@Component({
  selector: 'app-admin-activity-logs',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="container-fluid">
      <h2 class="mb-3">Admin Activity Logs</h2>

      <div class="card p-3 mb-3">
        <div class="row g-2">
          <div class="col-md-4"><input class="form-control" [(ngModel)]="search" (keyup.enter)="load()" placeholder="Search action or details..." /></div>
          <div class="col-md-3"><input type="date" class="form-control" [(ngModel)]="startDate" /></div>
          <div class="col-md-3"><input type="date" class="form-control" [(ngModel)]="endDate" /></div>
          <div class="col-md-2"><button class="btn btn-primary w-100" (click)="load()">Filter</button></div>
        </div>
      </div>

      <div class="card p-3">
        <table class="table table-sm table-hover mb-0">
          <thead>
            <tr><th>ID</th><th>Admin</th><th>Action</th><th>Entity</th><th>Details</th><th>Timestamp</th></tr>
          </thead>
          <tbody>
            <tr *ngFor="let l of logs">
              <td>#{{ l.id }}</td>
              <td>{{ l.admin_email }}</td>
              <td><span class="badge bg-info text-dark">{{ l.action }}</span></td>
              <td>{{ l.entity_type }} {{ l.entity_id ? '#' + l.entity_id : '' }}</td>
              <td>{{ l.details }}</td>
              <td>{{ l.created_at | date:'short' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  `,
})
export class AdminActivityLogsComponent implements OnInit {
  private adminService = inject(AdminService);
  logs: any[] = [];
  search = '';
  startDate = '';
  endDate = '';

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.adminService.getActivityLogs(this.search, this.startDate, this.endDate).subscribe({
      next: (res) => (this.logs = res.logs || []),
    });
  }
}
