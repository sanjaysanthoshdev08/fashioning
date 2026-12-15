import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-not-found-page',
  imports: [RouterLink],
  template: `
    <div class="wrap">
      <p class="code">404</p>
      <p>This page does not exist.</p>
      <a routerLink="/">Back to home</a>
    </div>
  `,
  styles: `
    .wrap { text-align: center; padding: 5rem 0; color: var(--muted); }
    .code { font-family: var(--font-display); font-size: 4rem; color: var(--ink); margin: 0; }
    a { color: var(--ink); font-weight: 500; }
  `,
})
export class NotFoundPage {}
