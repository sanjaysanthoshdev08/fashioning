import { HttpErrorResponse, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, switchMap, throwError } from 'rxjs';
import { AuthService, SKIP_AUTH } from './auth.service';

/**
 * Attaches the access token to API calls. On a 401 it refreshes the token once and retries the request;
 * if the refresh fails, the user is logged out locally and the original error is passed on.
 */
export const authInterceptor: HttpInterceptorFn = (request, next) => {
  if (!request.url.startsWith('/api/') || request.context.get(SKIP_AUTH)) {
    return next(request);
  }
  const auth = inject(AuthService);

  const withToken = (req: HttpRequest<unknown>) => {
    const token = auth.getAccessToken();
    return token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;
  };

  return next(withToken(request)).pipe(
    catchError((error: unknown) => {
      if (!(error instanceof HttpErrorResponse) || error.status !== 401) {
        return throwError(() => error);
      }
      return auth.refresh().pipe(
        switchMap((session) => {
          if (!session) {
            auth.clearSession();
            return throwError(() => error);
          }
          return next(withToken(request));
        }),
      );
    }),
  );
};
