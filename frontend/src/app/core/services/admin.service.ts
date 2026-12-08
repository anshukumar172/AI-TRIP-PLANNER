import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class AdminService {
  private http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:5000/api/admin';

  getDashboardStats(): Observable<any> {
    return this.http.get(`${this.apiUrl}/dashboard/stats`);
  }

  getUsersChart(range = '30d', groupBy = 'day', startDate = '', endDate = ''): Observable<any> {
    let params = new HttpParams().set('range', range).set('group_by', groupBy);
    if (startDate && endDate) params = params.set('start_date', startDate).set('end_date', endDate);
    return this.http.get(`${this.apiUrl}/dashboard/users-chart`, { params });
  }

  getTripsChart(range = '30d', groupBy = 'day', startDate = '', endDate = ''): Observable<any> {
    let params = new HttpParams().set('range', range).set('group_by', groupBy);
    if (startDate && endDate) params = params.set('start_date', startDate).set('end_date', endDate);
    return this.http.get(`${this.apiUrl}/dashboard/trips-chart`, { params });
  }

  getPopularDestinations(): Observable<any> {
    return this.http.get(`${this.apiUrl}/dashboard/destinations`);
  }

  getAiUsage(range = '30d', startDate = '', endDate = ''): Observable<any> {
    let params = new HttpParams().set('range', range);
    if (startDate && endDate) params = params.set('start_date', startDate).set('end_date', endDate);
    return this.http.get(`${this.apiUrl}/dashboard/ai-usage`, { params });
  }

  getUsers(search = '', filter = 'all', page = 1, limit = 10): Observable<any> {
    const params = new HttpParams()
      .set('search', search)
      .set('filter', filter)
      .set('page', page)
      .set('limit', limit);
    return this.http.get(`${this.apiUrl}/users`, { params });
  }

  getUserDetails(id: number): Observable<any> {
    return this.http.get(`${this.apiUrl}/users/${id}`);
  }

  updateUserStatus(id: number, status: 'ACTIVE' | 'INACTIVE' | 'SUSPENDED'): Observable<any> {
    return this.http.patch(`${this.apiUrl}/users/${id}/status`, { status });
  }

  deleteUser(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/users/${id}`);
  }

  getTrips(filters: { destination?: string; user?: string; status?: string; start_date?: string; sort?: string; page?: number; limit?: number }): Observable<any> {
    let params = new HttpParams()
      .set('page', filters.page || 1)
      .set('limit', filters.limit || 10)
      .set('sort', filters.sort || 'desc');
    if (filters.destination) params = params.set('destination', filters.destination);
    if (filters.user) params = params.set('user', filters.user);
    if (filters.status) params = params.set('status', filters.status);
    if (filters.start_date) params = params.set('start_date', filters.start_date);
    return this.http.get(`${this.apiUrl}/trips`, { params });
  }

  getTripDetails(id: number): Observable<any> {
    return this.http.get(`${this.apiUrl}/trips/${id}`);
  }

  deleteTrip(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/trips/${id}`);
  }

  getItineraries(destination = '', page = 1, limit = 10): Observable<any> {
    const params = new HttpParams().set('destination', destination).set('page', page).set('limit', limit);
    return this.http.get(`${this.apiUrl}/itineraries`, { params });
  }

  deleteItinerary(tripId: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/itineraries/${tripId}`);
  }

  getReports(search = '', status = ''): Observable<any> {
    const params = new HttpParams().set('search', search).set('status', status);
    return this.http.get(`${this.apiUrl}/reports`, { params });
  }

  updateReportStatus(id: number, status: string, admin_note: string): Observable<any> {
    return this.http.patch(`${this.apiUrl}/reports/${id}/status`, { status, admin_note });
  }

  getActivityLogs(search = '', startDate = '', endDate = '', page = 1): Observable<any> {
    let params = new HttpParams().set('search', search).set('page', page);
    if (startDate && endDate) params = params.set('start_date', startDate).set('end_date', endDate);
    return this.http.get(`${this.apiUrl}/activity-logs`, { params });
  }

  getSystemHealth(): Observable<any> {
    return this.http.get(`${this.apiUrl}/system/health`);
  }

  getSystemErrors(): Observable<any> {
    return this.http.get(`${this.apiUrl}/system/errors`);
  }

  getAdminProfile(): Observable<any> {
    return this.http.get(`${this.apiUrl}/profile`);
  }

  updateAdminProfile(payload: { full_name?: string; email?: string; phone?: string }): Observable<any> {
    return this.http.put(`${this.apiUrl}/profile`, payload);
  }

  changePassword(payload: { current_password: string; new_password: string }): Observable<any> {
    return this.http.put(`${this.apiUrl}/profile/password`, payload);
  }

  logoutAdmin(): Observable<any> {
    return this.http.post(`${this.apiUrl}/logout`, {});
  }
}
