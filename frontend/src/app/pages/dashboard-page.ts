import { DatePipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { errorMessage } from '../core/api-error';
import { User } from '../core/auth.models';
import { AuthService } from '../core/auth.service';
import { Avatar } from '../layout/avatar';

@Component({
  selector: 'app-dashboard-page',
  imports: [Avatar, DatePipe],
  template: `
    @if (error()) {
      <div class="alert" role="alert">{{ error() }}</div>
    } @else if (me(); as user) {
      <div class="hello">
        <app-avatar [name]="user.displayName" size="large" />
        <div>
          <h1>Hello, {{ user.displayName }}</h1>
          <p class="muted">This is your dashboard.</p>
        </div>
      </div>
      <dl class="cards">
        <div class="card"><dt>Email</dt><dd>{{ user.email }}</dd></div>
        <div class="card"><dt>Role</dt><dd>{{ user.role }}</dd></div>
        <div class="card"><dt>Member since</dt><dd>{{ user.createdAt | date: 'longDate' }}</dd></div>
      </dl>
      <div class="placeholder">Your Fashioning features will appear here.</div>
    } @else {
      <p class="muted loading" role="status">Loading your dashboard…</p>
    }
  `,
  styles: `
    .hello { display: flex; align-items: center; gap: 1rem; margin-bottom: 2rem; }
    h1 { font-family: var(--font-display); font-weight: 400; font-size: 2rem; margin: 0; }
    .muted { color: var(--muted); margin: 0; font-size: 0.9rem; }
    .cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr)); gap: 1rem; margin: 0 0 2rem; }
    .card { background: #fff; border: 1px solid var(--line); border-radius: 1rem; padding: 1.25rem; }
    dt { font-size: 0.7rem; letter-spacing: 0.08em; text-transform: uppercase; color: var(--muted); }
    dd { margin: 0.3rem 0 0; font-weight: 500; overflow: hidden; text-overflow: ellipsis; }
    .placeholder { border: 1px dashed #d4d4d8; border-radius: 1.5rem; padding: 2.5rem; text-align: center;
      color: var(--muted); font-size: 0.9rem; }
    .alert { padding: 0.75rem 1rem; border-radius: 0.75rem; background: #fef2f2; color: #b91c1c; }
    .loading { text-align: center; padding: 4rem 0; }
  `,
})
export class DashboardPage implements OnInit {
  private readonly auth = inject(AuthService);
  protected readonly me = signal<User | null>(null);
  protected readonly error = signal<string | null>(null);

  // Fetched from the API (not the cached login response) to prove the protected endpoint works.
  ngOnInit(): void {
    this.auth.me().subscribe({
      next: (user) => this.me.set(user),
      error: (e) => this.error.set(errorMessage(e)),
    });
  }
}
