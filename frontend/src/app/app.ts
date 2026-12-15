import { afterNextRender, Component, inject } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { AuthService } from './core/auth.service';
import { TopBar } from './layout/top-bar';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, TopBar],
  template: `
    <app-top-bar />
    <main class="container page">
      <router-outlet />
    </main>
    <footer class="footer">
      <div class="container footer-inner">
        <span>© {{ year }} Fashioning</span>
        <nav>
          <a routerLink="/privacy">Privacy</a>
          <a routerLink="/terms">Terms</a>
        </nav>
      </div>
    </footer>
  `,
  styles: `
    :host { display: flex; flex-direction: column; min-height: 100dvh; }
    .page { flex: 1; width: 100%; padding-top: 2.5rem; padding-bottom: 2.5rem; }
    .footer { border-top: 1px solid var(--line); font-size: 0.8rem; color: var(--muted); }
    .footer-inner { display: flex; justify-content: space-between; align-items: center; padding-top: 1.25rem;
      padding-bottom: 1.25rem; gap: 1rem; }
    nav { display: flex; gap: 1rem; }
    a { color: var(--muted); text-decoration: none; }
    a:hover { color: var(--ink); }
  `,
})
export class App {
  protected readonly year = new Date().getFullYear();

  constructor() {
    const auth = inject(AuthService);
    // Restore the session after a page reload (browser only; runs once the first render is done).
    afterNextRender(() => void auth.ensureInitialized());
  }
}
