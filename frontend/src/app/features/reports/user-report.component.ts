import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';

@Component({
  selector: 'app-user-report',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="container py-3">
      <div class="card p-4 mb-4">
        <h2 class="mb-2">📩 Report an Issue / Feedback</h2>
        <div *ngIf="message" class="alert alert-success">{{ message }}</div>
        <div *ngIf="errorMessage" class="alert alert-danger">{{ errorMessage }}</div>

        <div class="mb-3">
          <label class="form-label">Subject</label>
          <input class="form-control" [(ngModel)]="subject" placeholder="e.g. Itinerary feedback or bug report" />
        </div>
        <div class="mb-3">
          <label class="form-label">Description</label>
          <textarea class="form-control" rows="3" [(ngModel)]="description" placeholder="Describe the issue or feedback..."></textarea>
        </div>
        <button class="btn btn-primary" (click)="submit()" [disabled]="!subject.trim() || !description.trim()">Submit Report</button>
      </div>

      <div class="card p-4" *ngIf="myReports.length > 0">
        <h5>My Submitted Reports</h5>
        <div *ngFor="let r of myReports" class="border-bottom py-2">
          <strong>{{ r.subject }}</strong> <span class="badge bg-secondary ms-2">{{ r.status }}</span>
          <p class="small mb-1">{{ r.description }}</p>
          <p class="small text-success mb-0" *ngIf="r.admin_note">Admin Note: {{ r.admin_note }}</p>
        </div>
      </div>
    </div>
  `,
})
export class UserReportComponent implements OnInit {
  private http = inject(HttpClient);
  subject = '';
  description = '';
  message = '';
  errorMessage = '';
  myReports: any[] = [];

  ngOnInit(): void {
    this.loadMyReports();
  }

  loadMyReports(): void {
    this.http.get<any>('http://localhost:5000/api/reports/my').subscribe({
      next: (res) => (this.myReports = res.reports || []),
    });
  }

  submit(): void {
    this.message = '';
    this.errorMessage = '';
    this.http.post<any>('http://localhost:5000/api/reports', { subject: this.subject, description: this.description }).subscribe({
      next: () => {
        this.message = 'Report submitted successfully.';
        this.subject = '';
        this.description = '';
        this.loadMyReports();
      },
      error: (err) => (this.errorMessage = err.error?.error || 'Failed to submit report.'),
    });
  }
}
