import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { TripService } from '../../core/services/trip.service';

interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
}

@Component({
  selector: 'app-ai-chatbot',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="container py-3">
      <div class="card p-4">
        <div class="d-flex justify-content-between align-items-center mb-3">
          <div>
            <h2 class="mb-0">🤖 AI Trip Planner</h2>
            <small class="text-muted">Describe your trip naturally. I'll ask follow-up questions if needed.</small>
          </div>
          <button class="btn btn-outline-secondary btn-sm" (click)="clearChat()">Clear Conversation</button>
        </div>

        <div class="mb-3 d-flex flex-wrap gap-2">
          <button
            *ngFor="let prompt of suggestedPrompts"
            class="btn btn-sm btn-outline-primary"
            (click)="usePrompt(prompt)"
          >
            {{ prompt }}
          </button>
        </div>

        <div class="border rounded p-3 mb-3 bg-light" style="height: 380px; overflow-y: auto;">
          <div *ngIf="messages.length === 0" class="text-muted text-center mt-5">
            Start by typing a travel request below or clicking a suggested prompt!
          </div>

          <div *ngFor="let msg of messages" class="mb-3 d-flex" [class.justify-content-end]="msg.role === 'user'">
            <div
              class="p-3 rounded-3 pre-line"
              style="max-width: 75%;"
              [class.bg-primary]="msg.role === 'user'"
              [class.text-white]="msg.role === 'user'"
              [class.bg-white]="msg.role === 'assistant'"
              [class.border]="msg.role === 'assistant'"
            >
              {{ msg.text }}
            </div>
          </div>

          <div *ngIf="loading" class="text-muted">⏳ AI is thinking...</div>
        </div>

        <div *ngIf="errorMessage" class="alert alert-danger d-flex justify-content-between align-items-center">
          <span>{{ errorMessage }}</span>
          <button *ngIf="lastFailedMessage" class="btn btn-sm btn-outline-danger" (click)="retryLastMessage()">Retry</button>
        </div>

        <div class="input-group">
          <input
            type="text"
            class="form-control"
            [(ngModel)]="userInput"
            (keyup.enter)="sendMessage()"
            placeholder="e.g. Plan a trip to Goa for 3 days..."
            [disabled]="loading"
          />
          <button class="btn btn-primary" (click)="sendMessage()" [disabled]="loading || !userInput.trim()">
            Send
          </button>
        </div>

        <div *ngIf="generatedReady" class="mt-3 d-flex gap-2">
          <button class="btn btn-success" (click)="openItinerary()">✅ View, Edit & Save Itinerary</button>
        </div>
      </div>
    </div>
  `,
})
export class AiChatbotComponent {
  private tripService = inject(TripService);
  private router = inject(Router);

  conversationId = 'conv-' + Date.now();
  messages: ChatMessage[] = [];
  userInput = '';
  lastFailedMessage = '';
  loading = false;
  errorMessage = '';
  generatedReady = false;

  suggestedPrompts = [
    'Plan a trip to Goa for 3 days.',
    'Plan a 5-day budget trip to Manali for two people.',
    'I want to visit Jaipur for 4 days with my family. Budget ₹20,000.',
    'Plan a 7-day trip to Kerala focusing on nature and adventure.',
  ];

  usePrompt(prompt: string): void {
    this.userInput = prompt;
    this.sendMessage();
  }

  sendMessage(): void {
    const text = this.userInput.trim();
    if (!text || this.loading) return;

    this.lastFailedMessage = '';
    this.messages.push({ role: 'user', text });
    this.userInput = '';
    this.loading = true;
    this.errorMessage = '';

    this.tripService.planChatTrip({ message: text, conversation_id: this.conversationId }).subscribe({
      next: (res) => {
        this.loading = false;
        this.messages.push({ role: 'assistant', text: res.reply });

        if (res.status === 'ready' && res.itinerary) {
          this.generatedReady = true;
          const today = new Date().toISOString().split('T')[0];
          const extracted = res.extracted || {};
          this.tripService.setDraftTrip({
            title: res.itinerary.title || `Trip to ${res.itinerary.destination}`,
            destination: extracted.destination || res.itinerary.destination,
            start_date: extracted.start_date || today,
            end_date: extracted.end_date || today,
            duration: extracted.duration || res.itinerary.days?.length || 1,
            travellers: extracted.travellers || 1,
            budget: extracted.budget || res.itinerary.estimated_total_cost || 0,
            preferences: extracted.preferences || [],
            planning_method: 'CHATBOT',
            days: res.itinerary.days,
            classic_plan: res.itinerary.classic_plan,
            offbeat_plan: res.itinerary.offbeat_plan,
            recommended_attractions: res.itinerary.recommended_attractions,
            food_recommendations: res.itinerary.food_recommendations,
            travel_suggestions: res.itinerary.travel_suggestions,
            important_tips: res.itinerary.important_tips,
          });
        }
      },
      error: (err) => {
        this.loading = false;
        this.lastFailedMessage = text;
        this.userInput = text;
        this.errorMessage =
          err.status === 0
            ? 'Network error: Unable to reach the backend server.'
            : err.error?.error || 'Chatbot failed to respond. Please try again.';
      },
    });
  }

  retryLastMessage(): void {
    if (!this.lastFailedMessage) return;
    this.userInput = this.lastFailedMessage;
    this.sendMessage();
  }

  openItinerary(): void {
    this.router.navigate(['/itinerary']);
  }

  clearChat(): void {
    this.tripService.clearChatHistory(this.conversationId).subscribe();
    this.messages = [];
    this.generatedReady = false;
    this.conversationId = 'conv-' + Date.now();
  }
}
