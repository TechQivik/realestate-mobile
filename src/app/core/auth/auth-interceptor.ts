import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, from, switchMap, throwError } from 'rxjs';
import { NEEDS_SESSION } from '../api/http';
import { SessionStore } from './session-store';
import { TokenRefresher } from './token-refresher';

/**
 * Adds the access token, and after a 401 refreshes once and repeats the request.
 * Repeating is safe for an enquiry too: a 401 means the server refused it before doing anything.
 */
export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const token = inject(SessionStore).session()?.accessToken;
  if (!request.context.get(NEEDS_SESSION) || !token) return next(request);
  const refresher = inject(TokenRefresher);
  const withToken = (value: string) => request.clone({ setHeaders: { Authorization: `Bearer ${value}` } });

  return next(withToken(token)).pipe(
    catchError((error: unknown) => {
      if (!(error instanceof HttpErrorResponse) || error.status !== 401) return throwError(() => error);
      return from(refresher.refresh(token)).pipe(
        switchMap((fresh) => (fresh ? next(withToken(fresh)) : throwError(() => error))),
      );
    }),
  );
};
