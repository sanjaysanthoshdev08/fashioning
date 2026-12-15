import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { errorMessage } from '../core/api-error';
import { AuthService } from '../core/auth.service';
import { authFormStyles } from './auth-form.styles';

@Component({
  selector: 'app-reset-password-page',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <div class="card">
      <h1>Choose a new password</h1>
      <p class="subtitle">After saving, log in with your new password.</p>
      @if (!token) {
        <div class="alert" role="alert">This reset link is incomplete. Please request a new one.</div>
        <p class="footer"><a routerLink="/forgot-password">Request a new link</a></p>
      } @else if (done()) {
        <div class="alert ok" role="status">Your password was changed. You have been logged out everywhere.</div>
        <p class="footer"><a routerLink="/login">Log in</a></p>
      } @else {
        <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
          @if (error()) { <div class="alert" role="alert">{{ error() }}</div> }
          <div class="field">
            <label for="f-password">New password</label>
            <input id="f-password" type="password" formControlName="password" autocomplete="new-password" [class.invalid]="invalid()" />
            @if (invalid()) { <span class="field-error">Password must be 8 to 72 characters.</span> }
          </div>
          <button type="submit" class="button wide" [disabled]="busy()">{{ busy() ? 'Saving…' : 'Save new password' }}</button>
        </form>
      }
    </div>
  `,
  styles: authFormStyles,
})
export class ResetPasswordPage {
  private readonly auth = inject(AuthService);
  protected readonly token = inject(ActivatedRoute).snapshot.queryParamMap.get('token');
  protected readonly form = inject(NonNullableFormBuilder).group({
    password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72)]],
  });
  protected readonly busy = signal(false);
  protected readonly done = signal(false);
  protected readonly error = signal<string | null>(null);
  private readonly submitted = signal(false);

  protected invalid(): boolean {
    return this.submitted() && this.form.invalid;
  }

  protected submit(): void {
    this.submitted.set(true);
    this.error.set(null);
    if (this.form.invalid || !this.token) return;
    this.busy.set(true);
    this.auth.resetPassword(this.token, this.form.getRawValue().password).subscribe({
      next: () => this.done.set(true),
      error: (e) => {
        this.error.set(errorMessage(e));
        this.busy.set(false);
      },
    });
  }
}
