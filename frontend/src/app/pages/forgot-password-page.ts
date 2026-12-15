import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { errorMessage } from '../core/api-error';
import { AuthService } from '../core/auth.service';
import { authFormStyles } from './auth-form.styles';

@Component({
  selector: 'app-forgot-password-page',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <div class="card">
      <h1>Forgot password</h1>
      <p class="subtitle">We will email you a link to choose a new password.</p>
      @if (sent()) {
        <div class="alert ok" role="status">
          If an account exists for that email, a reset link is on its way. Check your inbox.
        </div>
      } @else {
        <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
          @if (error()) { <div class="alert" role="alert">{{ error() }}</div> }
          <div class="field">
            <label for="f-email">Email</label>
            <input id="f-email" type="email" formControlName="email" autocomplete="email" [class.invalid]="invalid()" />
            @if (invalid()) { <span class="field-error">Enter a valid email address.</span> }
          </div>
          <button type="submit" class="button wide" [disabled]="busy()">{{ busy() ? 'Sending…' : 'Send reset link' }}</button>
        </form>
      }
      <p class="footer"><a routerLink="/login">Back to log in</a></p>
    </div>
  `,
  styles: authFormStyles,
})
export class ForgotPasswordPage {
  private readonly auth = inject(AuthService);
  protected readonly form = inject(NonNullableFormBuilder).group({
    email: ['', [Validators.required, Validators.email]],
  });
  protected readonly busy = signal(false);
  protected readonly sent = signal(false);
  protected readonly error = signal<string | null>(null);
  private readonly submitted = signal(false);

  protected invalid(): boolean {
    return this.submitted() && this.form.invalid;
  }

  protected submit(): void {
    this.submitted.set(true);
    this.error.set(null);
    if (this.form.invalid) return;
    this.busy.set(true);
    this.auth.forgotPassword(this.form.getRawValue().email.trim()).subscribe({
      next: () => this.sent.set(true),
      error: (e) => {
        this.error.set(errorMessage(e));
        this.busy.set(false);
      },
    });
  }
}
