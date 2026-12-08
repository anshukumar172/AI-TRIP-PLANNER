import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from './core/services/auth.service';
import { TripService } from './core/services/trip.service';
import { LoginComponent } from './features/auth/login.component';
import { ManualPlannerComponent } from './features/manual-planner/manual-planner.component';
import { AiChatbotComponent } from './features/ai-chatbot/ai-chatbot.component';

describe('AI Trip Planner Frontend', () => {
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LoginComponent, ManualPlannerComponent, AiChatbotComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('AuthService stores token on login', () => {
    const auth = TestBed.inject(AuthService);
    auth.login({ email: 'a@b.com', password: 'Password1' }).subscribe((res) => {
      expect(res.token).toBe('jwt123');
      expect(auth.isAuthenticated()).toBeTrue();
    });
    const req = httpMock.expectOne('http://localhost:5000/api/auth/login');
    expect(req.request.method).toBe('POST');
    req.flush({ user: { id: 1, full_name: 'A', email: 'a@b.com', phone: '1234567' }, token: 'jwt123' });
  });

  it('LoginComponent validates required fields', () => {
    const fixture = TestBed.createComponent(LoginComponent);
    const comp = fixture.componentInstance;
    expect(comp.loginForm.valid).toBeFalse();
    comp.loginForm.setValue({ email: 'a@b.com', password: 'Password1' });
    expect(comp.loginForm.valid).toBeTrue();
  });

  it('ManualPlannerComponent validates date range and preferences', () => {
    const fixture = TestBed.createComponent(ManualPlannerComponent);
    const comp = fixture.componentInstance;
    comp.tripForm.patchValue({
      destination: 'Goa',
      start_date: '2026-12-18',
      end_date: '2026-12-15',
    });
    expect(comp.tripForm.hasError('invalidDateRange')).toBeTrue();
    comp.togglePreference('Beaches');
    expect(comp.selectedPreferences).toContain('Beaches');
  });

  it('TripService fetches trips', () => {
    const tripService = TestBed.inject(TripService);
    tripService.getTrips().subscribe((res) => {
      expect(res.trips.length).toBe(1);
    });
    const req = httpMock.expectOne('http://localhost:5000/api/trips');
    expect(req.request.method).toBe('GET');
    req.flush({ trips: [{ id: 1, title: 'Goa', destination: 'Goa', start_date: '2026-12-15', end_date: '2026-12-18', duration: 3, travellers: 2, budget: 10000, planning_method: 'MANUAL' }] });
  });

  it('AiChatbotComponent sends message and updates history', () => {
    const fixture = TestBed.createComponent(AiChatbotComponent);
    const comp = fixture.componentInstance;
    comp.userInput = 'Plan a trip to Goa for 3 days.';
    comp.sendMessage();

    const req = httpMock.expectOne('http://localhost:5000/api/trips/chat');
    expect(req.request.method).toBe('POST');
    req.flush({ status: 'needs_info', reply: 'How many people are travelling?' });

    expect(comp.messages.length).toBe(2);
    expect(comp.messages[1].text).toContain('How many people');
  });
});
