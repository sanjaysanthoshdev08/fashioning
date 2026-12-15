import { Component, ElementRef, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { Avatar } from './avatar';

@Component({
  selector: 'app-top-bar',
  imports: [RouterLink, RouterLinkActive, Avatar],
  host: {
    '(document:click)': 'closeIfOutside($event)',
    '(document:keydown.escape)': 'menuOpen.set(false)',
  },
  template: `
    <header class="bar">
      <div class="container inner">
        <a routerLink="/" class="brand">Fashioning</a>

        @switch (auth.status()) {
          @case ('authenticated') {
            <div class="right">
              <a routerLink="/dashboard" routerLinkActive="active" class="link hide-small">Dashboard</a>
              <div class="menu-wrap">
                <button type="button" class="avatar-button" (click)="menuOpen.set(!menuOpen())"
                        [attr.aria-expanded]="menuOpen()" aria-haspopup="menu"
                        [attr.aria-label]="'Account menu for ' + auth.user()!.displayName">
                  <app-avatar [name]="auth.user()!.displayName" />
                </button>
                @if (menuOpen()) {
                  <div class="menu" role="menu">
                    <p class="menu-name">{{ auth.user()!.displayName }}</p>
                    <p class="menu-email">{{ auth.user()!.email }}</p>
                    <hr />
                    <a role="menuitem" routerLink="/dashboard" (click)="menuOpen.set(false)">Dashboard</a>
                    <button role="menuitem" type="button" (click)="logout()">Log out</button>
                  </div>
                }
              </div>
            </div>
          }
          @case ('anonymous') {
            <nav class="right">
              <a routerLink="/login" class="link">Log in</a>
              <a routerLink="/register" class="button">Sign up</a>
            </nav>
          }
        }
      </div>
    </header>
  `,
  styles: `
    .bar { position: sticky; top: 0; z-index: 10; background: rgba(250, 250, 249, 0.92);
      backdrop-filter: blur(6px); border-bottom: 1px solid var(--line); }
    .inner { display: flex; align-items: center; justify-content: space-between; height: 4rem; }
    .brand { font-family: var(--font-display); font-size: 1.3rem; color: var(--ink); text-decoration: none; }
    .right { display: flex; align-items: center; gap: 1rem; }
    .link { color: var(--muted); text-decoration: none; font-size: 0.9rem; }
    .link:hover, .link.active { color: var(--ink); }
    .avatar-button { border: 0; background: none; padding: 0; cursor: pointer; border-radius: 50%; }
    .avatar-button:focus-visible { outline: 2px solid var(--ink); outline-offset: 2px; }
    .menu-wrap { position: relative; }
    .menu { position: absolute; right: 0; top: calc(100% + 0.5rem); width: 15rem; background: #fff;
      border: 1px solid var(--line); border-radius: 1rem; padding: 0.5rem; box-shadow: 0 10px 30px rgba(0,0,0,0.08); }
    .menu-name, .menu-email { margin: 0; padding: 0 0.75rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .menu-name { padding-top: 0.5rem; font-weight: 600; font-size: 0.9rem; }
    .menu-email { color: var(--muted); font-size: 0.8rem; padding-bottom: 0.5rem; }
    hr { border: 0; border-top: 1px solid var(--line); margin: 0.25rem 0; }
    .menu a, .menu button { display: block; width: 100%; text-align: left; padding: 0.55rem 0.75rem; border: 0;
      background: none; border-radius: 0.6rem; font: inherit; font-size: 0.9rem; color: var(--ink);
      text-decoration: none; cursor: pointer; }
    .menu a:hover, .menu button:hover { background: var(--soft); }
    @media (max-width: 480px) { .hide-small { display: none; } }
  `,
})
export class TopBar {
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly host = inject(ElementRef<HTMLElement>);
  protected readonly menuOpen = signal(false);

  protected closeIfOutside(event: Event): void {
    if (this.menuOpen() && !this.host.nativeElement.contains(event.target as Node)) {
      this.menuOpen.set(false);
    }
  }

  protected logout(): void {
    this.menuOpen.set(false);
    // Leave protected pages first, so the guard does not bounce to /login.
    this.router.navigateByUrl('/').then(() => this.auth.logout().subscribe());
  }
}
