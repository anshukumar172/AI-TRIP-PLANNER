import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminService } from '../../core/services/admin.service';

@Component({
  selector: 'app-admin-reports',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="container-fluid">
      <h2 class="mb-3">Reports & Feedback</h2>

      <div class="card p-3 mb-3">
        <div class="row g-2">
          <div class="col-md-6"><input class="form-control" [(ngModel)]="search" (keyup.enter)="loadReports()" placeholder="Search reports..." /></div>
          <div class="col-md-4">
            <select class="form-select" [(ngModel)]="status" (ngModelChange)="loadReports()">
              <option value="">All Statuses</option>
              <option value="PENDING">PENDING</option>
              <option value="IN_PROGRESS">IN_PROGRESS</option>
              <option value="RESOLVED">RESOLVED</option>
            </select>
          </div>
          <div class="col-md-2"><button class="btn btn-primary w-100" (click)="loadReports()">Filter</button></div>
        </div>
      </div>

      <div *ngIf="message" class="alert alert-success">{{ message }}</div>

      <div class="card p-3">
        <div *ngIf="reports.length === 0" class="text-muted">No reports found.</div>
        <div *ngFor="let r of reports" class="border-bottom py-3">
          <div class="d-flex justify-content-between align-items-start">
            <div>
              <h6 class="mb-1">{{ r.subject }} <span class="badge bg-secondary ms-2">{{ r.status }}</span></h6>
              <p class="small text-muted mb-1">From: {{ r.user_name }} ({{ r.user_email }}) | {{ r.created_at | date:'short' }}</p>
              <p class="mb-2">{{ r.description }}</p>
            </div>
          </div>
          <div class="row g-2 align-items-center">
            <div class="col-md-6">
              <input class="form-control form-control-sm" [(ngModel)]="r.admin_note" placeholder="Administrative resolution note..." />
            </div>
            <div class="col-md-3">
              <select class="form-select form-select-sm" [(ngModel)]="r.status">
                <option value="PENDING">PENDING</option>
                <option value="IN_PROGRESS">IN_PROGRESS</option>
                <option value="RESOLVED">RESOLVED</option>
              </select>
            </div>
            <div class="col-md-3">
              <button class="btn btn-sm btn-success w-100" (click)="saveReport(r)">Save Status</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class AdminReportsComponent implements OnInit {
  private adminService = inject(AdminService);
  reports: any[] = [];
  search = '';
  status = '';
  message = '';

  ngOnInit(): void {
    this.loadReports();
  }

  loadReports(): void {
    this.adminService.getReports(this.search, this.status).subscribe({
      next: (res) => (this.reports = res.reports || []),
    });
  }

  saveReport(r: any): void {
    this.adminService.updateReportStatus(r.id, r.status, r.admin_note || '').subscribe({
      next: () => {
        this.message = `Report #${r.id} updated.`;
        this.loadReports();
      },
    });
  }
}
