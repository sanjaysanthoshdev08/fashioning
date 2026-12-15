import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { errorMessage } from '../core/api-error';
import { AuthService } from '../core/auth.service';
import { authFormStyles } from './auth-form.styles';

@Component({
  selector: 'app-login-page',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <div class="card">
      <h1>Log in</h1>
      <p class="subtitle">Welcome back to Fashioning.</p>
      <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
        @if (error()) { <div class="alert" role="alert">{{ error() }}</div> }
        <div class="field">
          <label for="f-email">Email</label>
          <input id="f-email" type="email" formControlName="email" autocomplete="email" [class.invalid]="showError('email')" />
          @if (showError('email')) { <span class="field-error">Enter your email address.</span> }
        </div>
        <div class="field">
          <label for="f-password">Password</label>
          <input id="f-password" type="password" formControlName="password" autocomplete="current-password"
                 [class.invalid]="showError('password')" />
          @if (showError('password')) { <span class="field-error">Enter your password.</span> }
        </div>
        <div class="row"><a routerLink="/forgot-password">Forgot password?</a></div>
        <button type="submit" class="button wide" [disabled]="busy()">{{ busy() ? 'Logging in…' : 'Log in' }}</button>
      </form>
      <p class="footer">New here? <a routerLink="/register">Create an account</a></p>
    </div>
  `,
  styles: authFormStyles,
})
export class LoginPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly form = inject(NonNullableFormBuilder).group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);
  private readonly submitted = signal(false);

  protected showError(name: 'email' | 'password'): boolean {
    return this.submitted() && this.form.controls[name].invalid;
  }

  protected submit(): void {
    this.submitted.set(true);
    this.error.set(null);
    if (this.form.invalid) return;

    this.busy.set(true);
    const { email, password } = this.form.getRawValue();
    this.auth.login(email.trim(), password).subscribe({
      next: () => {
        const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
        // Only follow local paths, never another site.
        this.router.navigateByUrl(returnUrl?.startsWith('/') && !returnUrl.startsWith('//') ? returnUrl : '/dashboard');
      },
      error: (e) => {
        this.error.set(errorMessage(e));
        this.busy.set(false);
      },
    });
  }
}
