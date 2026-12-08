import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { adminGuard } from './core/guards/admin.guard';
import { LoginComponent } from './features/auth/login.component';
import { RegisterComponent } from './features/auth/register.component';
import { DashboardComponent } from './features/dashboard/dashboard.component';
import { ManualPlannerComponent } from './features/manual-planner/manual-planner.component';
import { AiChatbotComponent } from './features/ai-chatbot/ai-chatbot.component';
import { MyTripsComponent } from './features/trips/my-trips.component';
import { ItineraryComponent } from './features/itinerary/itinerary.component';
import { ProfileComponent } from './features/profile/profile.component';
import { UserReportComponent } from './features/reports/user-report.component';
import { AdminLayoutComponent } from './features/admin/admin-layout.component';
import { AdminOverviewComponent } from './features/admin/admin-overview.component';
import { AdminUsersComponent } from './features/admin/admin-users.component';
import { AdminTripsComponent } from './features/admin/admin-trips.component';
import { AdminItinerariesComponent } from './features/admin/admin-itineraries.component';
import { AdminAiAnalyticsComponent } from './features/admin/admin-ai-analytics.component';
import { AdminReportsComponent } from './features/admin/admin-reports.component';
import { AdminActivityLogsComponent } from './features/admin/admin-activity-logs.component';
import { AdminSystemComponent } from './features/admin/admin-system.component';
import { AdminSettingsComponent } from './features/admin/admin-settings.component';
import { AdminProfileComponent } from './features/admin/admin-profile.component';

export const routes: Routes = [
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  { path: 'login', component: LoginComponent },
  { path: 'register', component: RegisterComponent },
  { path: 'dashboard', component: DashboardComponent, canActivate: [authGuard] },
  { path: 'manual-planner', component: ManualPlannerComponent, canActivate: [authGuard] },
  { path: 'ai-chatbot', component: AiChatbotComponent, canActivate: [authGuard] },
  { path: 'trips', component: MyTripsComponent, canActivate: [authGuard] },
  { path: 'itinerary', component: ItineraryComponent, canActivate: [authGuard] },
  { path: 'itinerary/:id', component: ItineraryComponent, canActivate: [authGuard] },
  { path: 'reports', component: UserReportComponent, canActivate: [authGuard] },
  { path: 'profile', component: ProfileComponent, canActivate: [authGuard] },
  {
    path: 'admin',
    component: AdminLayoutComponent,
    canActivate: [adminGuard],
    children: [
      { path: '', redirectTo: 'overview', pathMatch: 'full' },
      { path: 'overview', component: AdminOverviewComponent },
      { path: 'users', component: AdminUsersComponent },
      { path: 'trips', component: AdminTripsComponent },
      { path: 'itineraries', component: AdminItinerariesComponent },
      { path: 'ai-analytics', component: AdminAiAnalyticsComponent },
      { path: 'reports', component: AdminReportsComponent },
      { path: 'activity-logs', component: AdminActivityLogsComponent },
      { path: 'system', component: AdminSystemComponent },
      { path: 'settings', component: AdminSettingsComponent },
      { path: 'profile', component: AdminProfileComponent },
    ],
  },
  { path: '**', redirectTo: 'dashboard' },
];
