import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../core/auth.service';

@Component({
  selector: 'app-home-page',
  imports: [RouterLink],
  template: `
    <section class="hero">
      <div>
        <p class="eyebrow">Coming soon</p>
        <h1>
          @if (auth.user(); as user) { Welcome back, {{ user.displayName }}. } @else { Fashioning starts here. }
        </h1>
        <p class="lead">
          The foundation is ready: secure accounts, a protected dashboard and a clean layout. Product features come next.
        </p>
        <div class="actions">
          @if (auth.isLoggedIn()) {
            <a routerLink="/dashboard" class="button">Go to dashboard</a>
          } @else {
            <a routerLink="/register" class="button">Create an account</a>
            <a routerLink="/login" class="button outline">Log in</a>
          }
        </div>
      </div>
      <div class="panel" aria-hidden="true"><span>F</span></div>
    </section>
  `,
  styles: `
    .hero { display: grid; gap: 2.5rem; align-items: center; padding: 2rem 0; }
    .eyebrow { font-size: 0.75rem; letter-spacing: 0.2em; text-transform: uppercase; color: var(--muted); margin: 0; }
    h1 { font-family: var(--font-display); font-weight: 400; font-size: clamp(2.2rem, 5vw, 3.2rem);
      line-height: 1.1; margin: 0.75rem 0 1rem; }
    .lead { color: var(--muted); max-width: 30rem; margin: 0; }
    .actions { display: flex; flex-wrap: wrap; gap: 0.75rem; margin-top: 2rem; }
    .panel { display: none; position: relative; aspect-ratio: 4 / 5; border-radius: 1.5rem; background: var(--ink);
      overflow: hidden; }
    .panel::before { content: ''; position: absolute; top: -4rem; right: -4rem; width: 18rem; height: 18rem;
      border-radius: 50%; background: rgba(231, 229, 228, 0.2); }
    .panel::after { content: ''; position: absolute; bottom: 2.5rem; left: 2.5rem; width: 10rem; height: 10rem;
      border-radius: 50%; background: rgba(253, 230, 138, 0.3); }
    .panel span { position: absolute; right: 2rem; bottom: 1.5rem; font-family: var(--font-display);
      font-size: 4rem; color: var(--paper); }
    @media (min-width: 768px) {
      .hero { grid-template-columns: 1fr 1fr; padding: 4rem 0; }
      .panel { display: block; }
    }
  `,
})
export class HomePage {
  protected readonly auth = inject(AuthService);
}
