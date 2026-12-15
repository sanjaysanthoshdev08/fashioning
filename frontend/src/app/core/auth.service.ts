import { HttpClient, HttpContext, HttpContextToken } from '@angular/common/http';
import { computed, inject, Injectable, PLATFORM_ID, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { catchError, finalize, firstValueFrom, map, Observable, of, shareReplay, tap } from 'rxjs';
import { AuthResponse, AuthStatus, RegisterRequest, User } from './auth.models';

/** Marks requests the interceptor must leave alone (no token, no refresh-and-retry). */
export const SKIP_AUTH = new HttpContextToken<boolean>(() => false);
const publicRequest = () => ({ context: new HttpContext().set(SKIP_AUTH, true), withCredentials: true });

const API = '/api/v1/auth';

/**
 * Holds the logged-in user as signals. The access token lives only in memory; the refresh token is an
 * httpOnly cookie the browser sends to /api/v1/auth, so a page reload restores the session via refresh().
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  private readonly userSignal = signal<User | null>(null);
  private readonly statusSignal = signal<AuthStatus>('loading');
  private accessToken: string | null = null;
  private refreshInFlight: Observable<AuthResponse | null> | null = null;
  private initialized: Promise<void> | null = null;

  readonly user = this.userSignal.asReadonly();
  readonly status = this.statusSignal.asReadonly();
  readonly isLoggedIn = computed(() => this.statusSignal() === 'authenticated');

  getAccessToken(): string | null {
    return this.accessToken;
  }

  /** Restores the session once (browser only). Guards await this before deciding. */
  ensureInitialized(): Promise<void> {
    if (!this.isBrowser) return Promise.resolve();
    this.initialized ??= firstValueFrom(this.refresh()).then(() => undefined);
    return this.initialized;
  }

  /**
   * Trades the refresh cookie for a new access token. Concurrent callers share one request,
   * which matters because the backend rotates the refresh token on every use.
   */
  refresh(): Observable<AuthResponse | null> {
    this.refreshInFlight ??= this.http.post<AuthResponse>(`${API}/refresh`, null, publicRequest()).pipe(
      tap((session) => this.startSession(session)),
      catchError(() => {
        this.clearSession();
        return of(null);
      }),
      finalize(() => (this.refreshInFlight = null)),
      shareReplay(1),
    );
    return this.refreshInFlight;
  }

  login(email: string, password: string): Observable<User> {
    return this.http.post<AuthResponse>(`${API}/login`, { email, password }, publicRequest()).pipe(
      tap((session) => this.startSession(session)),
      map((session) => session.user),
    );
  }

  register(request: RegisterRequest): Observable<User> {
    return this.http.post<AuthResponse>(`${API}/register`, request, publicRequest()).pipe(
      tap((session) => this.startSession(session)),
      map((session) => session.user),
    );
  }

  logout(): Observable<void> {
    return this.http.post<void>(`${API}/logout`, null, publicRequest()).pipe(
      catchError(() => of(undefined)), // log out locally even if the server is unreachable
      finalize(() => this.clearSession()),
    );
  }

  me(): Observable<User> {
    return this.http.get<User>(`${API}/me`).pipe(tap((user) => this.userSignal.set(user)));
  }

  forgotPassword(email: string): Observable<void> {
    return this.http.post<void>(`${API}/forgot-password`, { email }, publicRequest());
  }

  resetPassword(token: string, newPassword: string): Observable<void> {
    return this.http.post<void>(`${API}/reset-password`, { token, newPassword }, publicRequest());
  }

  /** Called by the interceptor when a 401 cannot be fixed by refreshing. */
  clearSession(): void {
    this.accessToken = null;
    this.userSignal.set(null);
    this.statusSignal.set('anonymous');
  }

  private startSession(session: AuthResponse): void {
    this.accessToken = session.accessToken;
    this.userSignal.set(session.user);
    this.statusSignal.set('authenticated');
  }
}
