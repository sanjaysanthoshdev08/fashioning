import { Component, computed, input } from '@angular/core';

/** Circle with the first letter of the user's name. */
@Component({
  selector: 'app-avatar',
  template: `<span class="avatar" [class.large]="size() === 'large'" aria-hidden="true">{{ initial() }}</span>`,
  styles: `
    .avatar {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 2.25rem;
      height: 2.25rem;
      border-radius: 50%;
      background: var(--ink);
      color: var(--paper);
      font-family: var(--font-display);
      font-weight: 600;
      font-size: 1rem;
      flex-shrink: 0;
    }
    .large {
      width: 3.5rem;
      height: 3.5rem;
      font-size: 1.5rem;
    }
  `,
})
export class Avatar {
  readonly name = input.required<string>();
  readonly size = input<'normal' | 'large'>('normal');

  // Array.from splits by code point, so names starting with an accent or emoji stay intact.
  protected readonly initial = computed(() => (Array.from(this.name().trim())[0] ?? '?').toLocaleUpperCase());
}
