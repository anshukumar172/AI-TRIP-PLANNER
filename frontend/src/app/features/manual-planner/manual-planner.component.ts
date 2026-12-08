import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { TripService } from '../../core/services/trip.service';

export function dateRangeValidator(control: AbstractControl): ValidationErrors | null {
  const start = control.get('start_date')?.value;
  const end = control.get('end_date')?.value;
  if (start && end && new Date(end) < new Date(start)) {
    return { invalidDateRange: true };
  }
  return null;
}

@Component({
  selector: 'app-manual-planner',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="container py-3">
      <div class="card p-4">
        <h2 class="mb-1">📝 Plan Your Trip (Manual)</h2>
        <p class="text-muted mb-4">Enter your trip details and let Groq AI generate a customized day-wise itinerary.</p>

        <div *ngIf="errorMessage" class="alert alert-danger">{{ errorMessage }}</div>

        <form [formGroup]="tripForm" (ngSubmit)="onSubmit()">
          <div class="row g-3">
            <div class="col-md-6">
              <label class="form-label">Destination *</label>
              <input type="text" class="form-control" formControlName="destination" placeholder="e.g. Goa, Manali, Jaipur" />
              <small class="text-danger" *ngIf="tripForm.get('destination')?.touched && tripForm.get('destination')?.invalid">
                Destination is required.
              </small>
            </div>

            <div class="col-md-3">
              <label class="form-label">Starting Date *</label>
              <input type="date" class="form-control" formControlName="start_date" [min]="today" />
            </div>

            <div class="col-md-3">
              <label class="form-label">Ending Date *</label>
              <input type="date" class="form-control" formControlName="end_date" [min]="tripForm.get('start_date')?.value || today" />
              <small class="text-danger" *ngIf="tripForm.hasError('invalidDateRange')">
                End date cannot be earlier than start date.
              </small>
            </div>

            <div class="col-md-3">
              <label class="form-label">Duration (Days)</label>
              <input type="text" class="form-control" [value]="computedDuration + ' Days'" readonly />
            </div>

            <div class="col-md-3">
              <label class="form-label">Travellers *</label>
              <input type="number" class="form-control" formControlName="travellers" min="1" />
            </div>

            <div class="col-md-3">
              <label class="form-label">Budget *</label>
              <input type="number" class="form-control" formControlName="budget" min="0" />
            </div>

            <div class="col-md-3">
              <label class="form-label">Currency</label>
              <select class="form-select" formControlName="currency">
                <option value="INR">INR (₹)</option>
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
              </select>
            </div>

            <div class="col-12">
              <label class="form-label">Travel Preferences</label>
              <div class="d-flex flex-wrap gap-2">
                <button
                  type="button"
                  *ngFor="let pref of availablePreferences"
                  class="btn btn-sm"
                  [class.btn-primary]="selectedPreferences.includes(pref)"
                  [class.btn-outline-secondary]="!selectedPreferences.includes(pref)"
                  (click)="togglePreference(pref)"
                >
                  {{ pref }}
                </button>
              </div>
            </div>

            <div class="col-12">
              <label class="form-label">Additional Requirements</label>
              <textarea class="form-control" rows="3" formControlName="description" placeholder="Any special requests, dietary needs, accessibility..."></textarea>
            </div>
          </div>

          <button type="submit" class="btn btn-primary btn-lg mt-4 w-100" [disabled]="tripForm.invalid || loading">
            {{ loading ? 'Generating Itinerary...' : '⚡ Generate My Trip' }}
          </button>
        </form>
      </div>
    </div>
  `,
})
export class ManualPlannerComponent {
  private fb = inject(FormBuilder);
  private tripService = inject(TripService);
  private router = inject(Router);

  today = new Date().toISOString().split('T')[0];
  loading = false;
  errorMessage = '';

  availablePreferences = [
    'Adventure',
    'Nature',
    'Beaches',
    'Historical Places',
    'Shopping',
    'Food',
    'Religious Places',
    'Wildlife',
    'Relaxation',
    'Local Experiences',
  ];
  selectedPreferences: string[] = [];

  tripForm = this.fb.group(
    {
      destination: ['', [Validators.required]],
      start_date: [this.today, [Validators.required]],
      end_date: [this.today, [Validators.required]],
      travellers: [2, [Validators.required, Validators.min(1)]],
      budget: [10000, [Validators.required, Validators.min(0)]],
      currency: ['INR'],
      description: [''],
    },
    { validators: dateRangeValidator }
  );

  get computedDuration(): number {
    const start = this.tripForm.get('start_date')?.value;
    const end = this.tripForm.get('end_date')?.value;
    if (!start || !end) return 1;
    const diff = Math.ceil((new Date(end).getTime() - new Date(start).getTime()) / (1000 * 60 * 60 * 24)) + 1;
    return Math.max(1, diff);
  }

  togglePreference(pref: string): void {
    const idx = this.selectedPreferences.indexOf(pref);
    if (idx >= 0) {
      this.selectedPreferences.splice(idx, 1);
    } else {
      this.selectedPreferences.push(pref);
    }
  }

  onSubmit(): void {
    if (this.tripForm.invalid) return;
    this.loading = true;
    this.errorMessage = '';

    const val = this.tripForm.value;
    this.tripService
      .planManualTrip({
        destination: val.destination!,
        start_date: val.start_date!,
        end_date: val.end_date!,
        travellers: Number(val.travellers),
        budget: Number(val.budget),
        currency: val.currency || 'INR',
        preferences: this.selectedPreferences,
        description: val.description || '',
      })
      .subscribe({
        next: (res) => {
          this.loading = false;
          this.tripService.setDraftTrip({
            ...res.trip_overview,
            planning_method: 'MANUAL',
            days: res.itinerary.days,
            classic_plan: res.itinerary.classic_plan,
            offbeat_plan: res.itinerary.offbeat_plan,
            recommended_attractions: res.itinerary.recommended_attractions,
            food_recommendations: res.itinerary.food_recommendations,
            travel_suggestions: res.itinerary.travel_suggestions,
            important_tips: res.itinerary.important_tips,
          });
          this.router.navigate(['/itinerary']);
        },
        error: (err) => {
          this.loading = false;
          this.errorMessage = err.error?.error || 'Failed to generate itinerary. Please try again.';
        },
      });
  }
}
