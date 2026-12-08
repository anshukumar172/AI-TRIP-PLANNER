import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { BehaviorSubject, Observable } from 'rxjs';

export interface ItineraryActivity {
  id?: number;
  activity_time: string;
  activity_name: string;
  place_name: string;
  description: string;
  estimated_cost: number;
}

export interface ItineraryDay {
  id?: number;
  day_number: number;
  date?: string;
  activities: ItineraryActivity[];
}

export interface Trip {
  id?: number;
  title: string;
  destination: string;
  start_date: string;
  end_date: string;
  duration: number;
  travellers: number;
  budget: number;
  preferences?: string[];
  description?: string;
  planning_method: 'MANUAL' | 'CHATBOT';
  status?: 'UPCOMING' | 'COMPLETED' | 'CANCELLED';
  created_at?: string;
  days?: ItineraryDay[];
  classic_plan?: string;
  offbeat_plan?: string;
  recommended_attractions?: string[];
  food_recommendations?: string[];
  travel_suggestions?: string[];
  important_tips?: string[];
}

@Injectable({ providedIn: 'root' })
export class TripService {
  private http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:5000/api';

  // Shared draft state so both Manual Planner and AI Chatbot lead to the same Itinerary Result Page
  private draftTripSubject = new BehaviorSubject<Trip | null>(null);
  draftTrip$ = this.draftTripSubject.asObservable();

  setDraftTrip(trip: Trip | null): void {
    this.draftTripSubject.next(trip);
  }

  getDraftTrip(): Trip | null {
    return this.draftTripSubject.value;
  }

  getTrips(filters?: {
    destination?: string;
    status?: string;
    planning_method?: string;
    start_date?: string;
  }): Observable<{ trips: Trip[] }> {
    let params = new HttpParams();
    if (filters?.destination) params = params.set('destination', filters.destination);
    if (filters?.status) params = params.set('status', filters.status);
    if (filters?.planning_method) params = params.set('planning_method', filters.planning_method);
    if (filters?.start_date) params = params.set('start_date', filters.start_date);
    return this.http.get<{ trips: Trip[] }>(`${this.apiUrl}/trips`, { params });
  }

  getTripById(id: number): Observable<{ trip: Trip }> {
    return this.http.get<{ trip: Trip }>(`${this.apiUrl}/trips/${id}`);
  }

  createTrip(trip: Trip): Observable<{ trip: Trip }> {
    return this.http.post<{ trip: Trip }>(`${this.apiUrl}/trips`, trip);
  }

  updateTrip(id: number, updates: Partial<Trip>): Observable<{ trip: Trip }> {
    return this.http.put<{ trip: Trip }>(`${this.apiUrl}/trips/${id}`, updates);
  }

  deleteTrip(id: number): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(`${this.apiUrl}/trips/${id}`);
  }

  planManualTrip(payload: {
    destination: string;
    start_date: string;
    end_date: string;
    travellers: number;
    budget: number;
    currency: string;
    preferences: string[];
    description: string;
  }): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/trips/manual`, payload);
  }

  planChatTrip(payload: { message: string; conversation_id: string }): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/trips/chat`, payload);
  }

  clearChatHistory(conversationId: string): Observable<any> {
    return this.http.delete(`${this.apiUrl}/chat/history/${conversationId}`);
  }
}
