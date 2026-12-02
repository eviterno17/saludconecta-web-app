import {
  HttpBackend,
  HttpClient,
  HttpErrorResponse,
  HttpInterceptorFn,
} from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import {
  BehaviorSubject,
  catchError,
  filter,
  switchMap,
  take,
  throwError,
} from 'rxjs';
import { AuthTokens } from '../../features/auth/data/identity.repository';
import { TokenSessionStorage } from '../auth/token-session.storage';
import { APP_CONFIG } from '../config/app-config';

const PUBLIC_PATHS = ['/api/v1/sessions', '/api/v1/sessions/refresh'];
let isRefreshing = false;
const refreshSubject = new BehaviorSubject<string | null>(null);

function isPublicRequest(url: string): boolean {
  return PUBLIC_PATHS.some((path) => url.endsWith(path));
}

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const storage = inject(TokenSessionStorage);
  const config = inject(APP_CONFIG);
  const router = inject(Router);
  const httpBackend = inject(HttpBackend);

  const tokens = storage.tokens();
  const authReq =
    !isPublicRequest(req.url) && tokens?.accessToken
      ? req.clone({
          setHeaders: {
            Authorization: `Bearer ${tokens.accessToken}`,
          },
        })
      : req;

  return next(authReq).pipe(
    catchError((error: unknown) => {
      if (
        !(error instanceof HttpErrorResponse) ||
        error.status !== 401 ||
        isPublicRequest(req.url) ||
        req.headers.has('X-Sc-Retried')
      ) {
        return throwError(() => error);
      }

      const currentTokens = storage.tokens();
      if (!currentTokens?.refreshToken) {
        storage.clear();
        void router.navigateByUrl('/login');
        return throwError(() => error);
      }

      if (isRefreshing) {
        return refreshSubject.pipe(
          filter((token): token is string => token !== null),
          take(1),
          switchMap((newToken) =>
            next(
              req.clone({
                setHeaders: {
                  Authorization: `Bearer ${newToken}`,
                  'X-Sc-Retried': 'true',
                },
              }),
            ),
          ),
        );
      }

      isRefreshing = true;
      refreshSubject.next(null);
      const rawHttp = new HttpClient(httpBackend);

      return rawHttp
        .post<AuthTokens>(`${config.apiBaseUrl}/api/v1/sessions/refresh`, {
          refreshToken: currentTokens.refreshToken,
        })
        .pipe(
          switchMap((freshTokens) => {
            isRefreshing = false;
            storage.setTokens(freshTokens);
            refreshSubject.next(freshTokens.accessToken);
            return next(
              req.clone({
                setHeaders: {
                  Authorization: `Bearer ${freshTokens.accessToken}`,
                  'X-Sc-Retried': 'true',
                },
              }),
            );
          }),
          catchError((refreshErr) => {
            isRefreshing = false;
            storage.clear();
            void router.navigateByUrl('/login');
            return throwError(() => refreshErr);
          }),
        );
    }),
  );
};
