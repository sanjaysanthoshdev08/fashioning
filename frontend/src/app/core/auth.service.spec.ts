import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { authInterceptor } from './auth.interceptor';
import { AuthResponse } from './auth.models';
import { AuthService } from './auth.service';

const user = { id: 'u1', email: 'ada@example.com', displayName: 'Ada', role: 'USER', createdAt: '2026-01-01T00:00:00Z' };
const session = (token: string): AuthResponse => ({ accessToken: token, tokenType: 'Bearer', expiresIn: 900, user });

describe('AuthService', () => {
  let auth: AuthService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withInterceptors([authInterceptor])), provideHttpClientTesting()],
    });
    auth = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('starts in the loading state', () => {
    expect(auth.status()).toBe('loading');
    expect(auth.user()).toBeNull();
  });

  it('login stores the user and token, without sending an Authorization header', async () => {
    const result = firstValueFrom(auth.login('ada@example.com', 'secret-123'));

    const req = http.expectOne('/api/v1/auth/login');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ email: 'ada@example.com', password: 'secret-123' });
    expect(req.request.headers.has('Authorization')).toBe(false);
    expect(req.request.withCredentials).toBe(true);
    req.flush(session('token-1'));

    expect(await result).toEqual(user);
    expect(auth.status()).toBe('authenticated');
    expect(auth.user()?.displayName).toBe('Ada');
    expect(auth.getAccessToken()).toBe('token-1');
  });

  it('register posts the form and logs the user in', async () => {
    const result = firstValueFrom(auth.register({ displayName: 'Ada', email: 'ada@example.com', password: 'secret-123' }));
    http.expectOne('/api/v1/auth/register').flush(session('token-2'), { status: 201, statusText: 'Created' });

    await result;
    expect(auth.isLoggedIn()).toBe(true);
    expect(auth.getAccessToken()).toBe('token-2');
  });

  it('restores the session on start via the refresh cookie', async () => {
    const ready = auth.ensureInitialized();
    http.expectOne('/api/v1/auth/refresh').flush(session('restored'));

    await ready;
    expect(auth.status()).toBe('authenticated');
    expect(auth.getAccessToken()).toBe('restored');
  });

  it('becomes anonymous when there is no valid refresh cookie', async () => {
    const ready = auth.ensureInitialized();
    http.expectOne('/api/v1/auth/refresh').flush(
      { code: 'INVALID_REFRESH_TOKEN', message: 'expired' },
      { status: 401, statusText: 'Unauthorized' },
    );

    await ready;
    expect(auth.status()).toBe('anonymous');
    expect(auth.user()).toBeNull();
  });

  it('shares one refresh request between concurrent callers', async () => {
    const a = firstValueFrom(auth.refresh());
    const b = firstValueFrom(auth.refresh());

    const requests = http.match('/api/v1/auth/refresh');
    expect(requests.length).toBe(1);
    requests[0].flush(session('shared'));

    expect((await a)?.accessToken).toBe('shared');
    expect((await b)?.accessToken).toBe('shared');
  });

  it('logout clears the session even if the server call fails', async () => {
    auth.login('ada@example.com', 'secret-123').subscribe();
    http.expectOne('/api/v1/auth/login').flush(session('token-1'));

    const done = firstValueFrom(auth.logout(), { defaultValue: undefined });
    http.expectOne('/api/v1/auth/logout').flush(null, { status: 500, statusText: 'Server Error' });
    await done;

    expect(auth.status()).toBe('anonymous');
    expect(auth.getAccessToken()).toBeNull();
  });

  it('sends forgot-password and reset-password requests', () => {
    auth.forgotPassword('ada@example.com').subscribe();
    const forgot = http.expectOne('/api/v1/auth/forgot-password');
    expect(forgot.request.body).toEqual({ email: 'ada@example.com' });
    forgot.flush(null, { status: 202, statusText: 'Accepted' });

    auth.resetPassword('tok', 'new-pass-123').subscribe();
    const reset = http.expectOne('/api/v1/auth/reset-password');
    expect(reset.request.body).toEqual({ token: 'tok', newPassword: 'new-pass-123' });
    reset.flush(null, { status: 204, statusText: 'No Content' });
  });
});
