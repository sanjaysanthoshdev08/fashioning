import { HttpClient, HttpErrorResponse, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { authInterceptor } from './auth.interceptor';
import { AuthResponse } from './auth.models';
import { AuthService } from './auth.service';

const user = { id: 'u1', email: 'ada@example.com', displayName: 'Ada', role: 'USER', createdAt: '2026-01-01T00:00:00Z' };
const session = (token: string): AuthResponse => ({ accessToken: token, tokenType: 'Bearer', expiresIn: 900, user });
const unauthorized = { status: 401, statusText: 'Unauthorized' };

describe('authInterceptor', () => {
  let client: HttpClient;
  let auth: AuthService;
  let http: HttpTestingController;

  /** Logs in so the service holds an access token. */
  function loginWith(token: string): void {
    auth.login('ada@example.com', 'secret-123').subscribe();
    http.expectOne('/api/v1/auth/login').flush(session(token));
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withInterceptors([authInterceptor])), provideHttpClientTesting()],
    });
    client = TestBed.inject(HttpClient);
    auth = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('attaches the access token to API calls', () => {
    loginWith('token-1');
    client.get('/api/v1/auth/me').subscribe();

    const req = http.expectOne('/api/v1/auth/me');
    expect(req.request.headers.get('Authorization')).toBe('Bearer token-1');
    req.flush(user);
  });

  it('does not attach the token to non-API URLs', () => {
    loginWith('token-1');
    client.get('https://example.com/data').subscribe();

    const req = http.expectOne('https://example.com/data');
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush({});
  });

  it('refreshes once on 401 and retries with the new token', async () => {
    loginWith('expired');
    const result = firstValueFrom(client.get('/api/v1/auth/me'));

    http.expectOne('/api/v1/auth/me').flush({ code: 'UNAUTHORIZED' }, unauthorized);
    http.expectOne('/api/v1/auth/refresh').flush(session('fresh'));
    const retry = http.expectOne('/api/v1/auth/me');
    expect(retry.request.headers.get('Authorization')).toBe('Bearer fresh');
    retry.flush(user);

    expect(await result).toEqual(user);
  });

  it('uses a single refresh when several requests get 401 at the same time', async () => {
    loginWith('expired');
    const results = Promise.all([
      firstValueFrom(client.get('/api/v1/a')),
      firstValueFrom(client.get('/api/v1/b')),
      firstValueFrom(client.get('/api/v1/c')),
    ]);

    for (const url of ['/api/v1/a', '/api/v1/b', '/api/v1/c']) {
      http.expectOne(url).flush({ code: 'UNAUTHORIZED' }, unauthorized);
    }
    const refreshes = http.match('/api/v1/auth/refresh');
    expect(refreshes.length).toBe(1);
    refreshes[0].flush(session('fresh'));

    for (const url of ['/api/v1/a', '/api/v1/b', '/api/v1/c']) {
      const retry = http.expectOne(url);
      expect(retry.request.headers.get('Authorization')).toBe('Bearer fresh');
      retry.flush({ ok: url });
    }
    expect(await results).toHaveLength(3);
  });

  it('logs out locally and passes the 401 on when the refresh fails', async () => {
    loginWith('expired');
    const result = firstValueFrom(client.get('/api/v1/auth/me')).catch((e: unknown) => e);

    http.expectOne('/api/v1/auth/me').flush({ code: 'UNAUTHORIZED' }, unauthorized);
    http.expectOne('/api/v1/auth/refresh').flush({ code: 'INVALID_REFRESH_TOKEN' }, unauthorized);

    const error = await result;
    expect(error).toBeInstanceOf(HttpErrorResponse);
    expect((error as HttpErrorResponse).status).toBe(401);
    expect(auth.status()).toBe('anonymous');
    http.expectNone('/api/v1/auth/me');
  });

  it('passes other errors through without refreshing', async () => {
    loginWith('token-1');
    const result = firstValueFrom(client.get('/api/v1/auth/me')).catch((e: unknown) => e);

    http.expectOne('/api/v1/auth/me').flush({ code: 'FORBIDDEN' }, { status: 403, statusText: 'Forbidden' });

    expect(((await result) as HttpErrorResponse).status).toBe(403);
    http.expectNone('/api/v1/auth/refresh');
  });

  it('never retries the public auth endpoints', async () => {
    const result = firstValueFrom(auth.login('ada@example.com', 'wrong')).catch((e: unknown) => e);
    http.expectOne('/api/v1/auth/login').flush({ code: 'INVALID_CREDENTIALS' }, unauthorized);

    expect(((await result) as HttpErrorResponse).status).toBe(401);
    http.expectNone('/api/v1/auth/refresh');
  });
});
