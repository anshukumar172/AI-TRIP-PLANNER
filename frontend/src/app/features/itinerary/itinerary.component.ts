import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Trip, TripService } from '../../core/services/trip.service';

@Component({
  selector: 'app-itinerary',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="container py-3" *ngIf="trip; else noTrip">
      <div class="card p-4 mb-4">
        <div class="d-flex justify-content-between align-items-start flex-wrap gap-2">
          <div>
            <span class="badge bg-info text-dark mb-2">{{ trip.planning_method }}</span>
            <h2 class="mb-1">{{ trip.title }}</h2>
            <p class="text-muted mb-0">
              📍 {{ trip.destination }} | 📅 {{ trip.start_date | date:'mediumDate' }} - {{ trip.end_date | date:'mediumDate' }}
              ({{ trip.duration }} Days) | 👥 {{ trip.travellers }} Travellers | 💰 Budget: {{ trip.budget }}
            </p>
          </div>
          <div class="d-flex gap-2">
            <button class="btn btn-outline-secondary btn-sm" (click)="editMode = !editMode">
              {{ editMode ? 'Done Editing' : '✏️ Edit Itinerary' }}
            </button>
            <button class="btn btn-success btn-sm" (click)="saveTrip()" [disabled]="saving">
              {{ saving ? 'Saving...' : '💾 Save Trip' }}
            </button>
            <button *ngIf="trip.id" class="btn btn-danger btn-sm" (click)="deleteTrip()">🗑️ Delete</button>
          </div>
        </div>

        <div *ngIf="statusMessage" class="alert alert-success mt-3 mb-0">{{ statusMessage }}</div>
        <div *ngIf="errorMessage" class="alert alert-danger mt-3 mb-0">{{ errorMessage }}</div>
      </div>

      <!-- Classic vs Off-beat Plan Comparison -->
      <div class="row g-3 mb-4" *ngIf="trip.classic_plan || trip.offbeat_plan">
        <div class="col-md-6" *ngIf="trip.classic_plan">
          <div class="card p-3 h-100">
            <h5>🏛️ Classic Tourist Plan</h5>
            <p class="pre-line mb-0">{{ trip.classic_plan }}</p>
          </div>
        </div>
        <div class="col-md-6" *ngIf="trip.offbeat_plan">
          <div class="card p-3 h-100">
            <h5>🌿 Off-beat / Local Plan</h5>
            <p class="pre-line mb-0">{{ trip.offbeat_plan }}</p>
          </div>
        </div>
      </div>

      <!-- Day-wise Itinerary -->
      <div class="card p-4 mb-4" *ngFor="let day of trip.days">
        <h4 class="mb-3">Day {{ day.day_number }} <small class="text-muted" *ngIf="day.date">({{ day.date | date:'mediumDate' }})</small></h4>
        <div class="row g-3">
          <div class="col-md-4" *ngFor="let act of day.activities">
            <div class="border rounded p-3 h-100 bg-light">
              <span class="badge bg-primary mb-2">{{ act.activity_time }}</span>
              <div *ngIf="!editMode">
                <h6>{{ act.activity_name }}</h6>
                <p class="small text-muted mb-1" *ngIf="act.place_name">📍 {{ act.place_name }}</p>
                <p class="small pre-line mb-1">{{ act.description }}</p>
                <span class="badge bg-secondary">Est. Cost: ₹{{ act.estimated_cost || 0 }}</span>
              </div>
              <div *ngIf="editMode">
                <input class="form-control form-control-sm mb-1" [(ngModel)]="act.activity_name" placeholder="Activity" />
                <input class="form-control form-control-sm mb-1" [(ngModel)]="act.place_name" placeholder="Place" />
                <textarea class="form-control form-control-sm mb-1" rows="2" [(ngModel)]="act.description"></textarea>
                <input type="number" class="form-control form-control-sm" [(ngModel)]="act.estimated_cost" placeholder="Est. Cost" />
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Additional Info -->
      <div class="row g-3" *ngIf="trip.recommended_attractions?.length || trip.food_recommendations?.length">
        <div class="col-md-6" *ngIf="trip.recommended_attractions?.length">
          <div class="card p-3">
            <h6>Recommended Attractions</h6>
            <ul class="mb-0">
              <li *ngFor="let item of trip.recommended_attractions">{{ item }}</li>
            </ul>
          </div>
        </div>
        <div class="col-md-6" *ngIf="trip.food_recommendations?.length">
          <div class="card p-3">
            <h6>Food Recommendations</h6>
            <ul class="mb-0">
              <li *ngFor="let item of trip.food_recommendations">{{ item }}</li>
            </ul>
          </div>
        </div>
      </div>
    </div>

    <ng-template #noTrip>
      <div class="container py-5 text-center">
        <p class="text-muted">No itinerary loaded. Plan a trip using Manual Planner or AI Chatbot.</p>
      </div>
    </ng-template>
  `,
})
export class ItineraryComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private tripService = inject(TripService);

  trip: Trip | null = null;
  editMode = false;
  saving = false;
  statusMessage = '';
  errorMessage = '';

  ngOnInit(): void {
    const idParam = this.route.snapshot.paramMap.get('id');
    if (idParam) {
      this.tripService.getTripById(Number(idParam)).subscribe({
        next: (res) => (this.trip = res.trip),
        error: () => (this.errorMessage = 'Could not load trip.'),
      });
    } else {
      this.trip = this.tripService.getDraftTrip();
    }
  }

  saveTrip(): void {
    if (!this.trip) return;
    this.saving = true;
    this.statusMessage = '';
    this.errorMessage = '';

    if (this.trip.id) {
      this.tripService.updateTrip(this.trip.id, this.trip).subscribe({
        next: (res) => {
          this.saving = false;
          this.trip = { ...this.trip!, ...res.trip };
          this.statusMessage = 'Trip updated successfully!';
        },
        error: (err) => {
          this.saving = false;
          this.errorMessage = err.error?.error || 'Failed to update trip.';
        },
      });
    } else {
      this.tripService.createTrip(this.trip).subscribe({
        next: (res) => {
          this.saving = false;
          this.trip!.id = res.trip.id;
          this.statusMessage = 'Trip saved to your account!';
        },
        error: (err) => {
          this.saving = false;
          this.errorMessage = err.error?.error || 'Failed to save trip.';
        },
      });
    }
  }

  deleteTrip(): void {
    if (!this.trip?.id || !confirm('Are you sure you want to delete this trip?')) return;
    this.tripService.deleteTrip(this.trip.id).subscribe({
      next: () => this.router.navigate(['/trips']),
      error: (err) => (this.errorMessage = err.error?.error || 'Failed to delete trip.'),
    });
  }
}
