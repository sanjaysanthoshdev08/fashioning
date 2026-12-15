import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { errorMessage, fieldErrors } from '../core/api-error';
import { AuthService } from '../core/auth.service';
import { authFormStyles } from './auth-form.styles';

type Field = 'displayName' | 'email' | 'password';

const CLIENT_MESSAGES: Record<Field, string> = {
  displayName: 'Enter your name (up to 100 characters).',
  email: 'Enter a valid email address.',
  password: 'Password must be 8 to 72 characters.',
};

@Component({
  selector: 'app-register-page',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <div class="card">
      <h1>Create account</h1>
      <p class="subtitle">Join Fashioning in a few seconds.</p>
      <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
        @if (error()) { <div class="alert" role="alert">{{ error() }}</div> }
        <div class="field">
          <label for="f-displayName">Name</label>
          <input id="f-displayName" formControlName="displayName" autocomplete="name" [class.invalid]="message('displayName')" />
          @if (message('displayName'); as m) { <span class="field-error">{{ m }}</span> }
        </div>
        <div class="field">
          <label for="f-email">Email</label>
          <input id="f-email" type="email" formControlName="email" autocomplete="email" [class.invalid]="message('email')" />
          @if (message('email'); as m) { <span class="field-error">{{ m }}</span> }
        </div>
        <div class="field">
          <label for="f-password">Password</label>
          <input id="f-password" type="password" formControlName="password" autocomplete="new-password"
                 placeholder="At least 8 characters" [class.invalid]="message('password')" />
          @if (message('password'); as m) { <span class="field-error">{{ m }}</span> }
        </div>
        <button type="submit" class="button wide" [disabled]="busy()">
          {{ busy() ? 'Creating account…' : 'Create account' }}
        </button>
      </form>
      <p class="footer">Already have an account? <a routerLink="/login">Log in</a></p>
    </div>
  `,
  styles: authFormStyles,
})
export class RegisterPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly form = inject(NonNullableFormBuilder).group({
    displayName: ['', [Validators.required, Validators.maxLength(100), Validators.pattern(/\S/)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(254)]],
    password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72)]],
  });
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);
  private readonly serverErrors = signal<Record<string, string>>({});
  private readonly submitted = signal(false);

  protected message(field: Field): string | null {
    const server = this.serverErrors()[field];
    if (server) return server;
    return this.submitted() && this.form.controls[field].invalid ? CLIENT_MESSAGES[field] : null;
  }

  protected submit(): void {
    this.submitted.set(true);
    this.error.set(null);
    this.serverErrors.set({});
    if (this.form.invalid) return;

    this.busy.set(true);
    const { displayName, email, password } = this.form.getRawValue();
    this.auth.register({ displayName: displayName.trim(), email: email.trim(), password }).subscribe({
      next: () => this.router.navigateByUrl('/dashboard'),
      error: (e) => {
        const fields = fieldErrors(e);
        this.serverErrors.set(fields);
        this.error.set(Object.keys(fields).length ? null : errorMessage(e));
        this.busy.set(false);
      },
    });
  }
}
