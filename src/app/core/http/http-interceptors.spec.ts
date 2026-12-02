import { HttpClient, HttpErrorResponse, provideHttpClient, withInterceptors } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TokenSessionStorage } from '../auth/token-session.storage';
import { APP_CONFIG } from '../config/app-config';
import { parseApiError } from './api-error';
import { authInterceptor } from './auth.interceptor';
import { correlationIdInterceptor } from './correlation-id.interceptor';
import { timeoutInterceptor } from './timeout.interceptor';

describe('HTTP Interceptors & ProblemDetails', () => {
  let http: HttpClient;
  let controller: HttpTestingController;
  let storage: TokenSessionStorage;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: APP_CONFIG,
          useValue: {
            apiBaseUrl: 'https://saludconecta-api-gateway.onrender.com',
            useMocks: false,
            timeoutMs: 75000,
          },
        },
        provideHttpClient(
          withInterceptors([
            correlationIdInterceptor,
            timeoutInterceptor,
            authInterceptor,
          ]),
        ),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpClient);
    controller = TestBed.inject(HttpTestingController);
    storage = TestBed.inject(TokenSessionStorage);
  });

  afterEach(() => {
    controller.verify();
    storage.clear();
  });

  it('adds X-Correlation-Id and Bearer token on protected endpoints', () => {
    storage.setTokens({
      accessToken: 'acc-1',
      expiresIn: 600,
      refreshToken: 'ref-1',
      role: 'PROFESSIONAL',
    });

    http
      .get('https://saludconecta-api-gateway.onrender.com/api/v1/me')
      .subscribe();

    const req = controller.expectOne(
      'https://saludconecta-api-gateway.onrender.com/api/v1/me',
    );
    expect(req.request.headers.get('Authorization')).toBe('Bearer acc-1');
    expect(req.request.headers.get('X-Correlation-Id')).toBeTruthy();
    req.flush({ accountId: '1' });
  });

  it('refreshes token on 401 and retries original request once', () => {
    storage.setTokens({
      accessToken: 'expired',
      expiresIn: 600,
      refreshToken: 'ref-1',
      role: 'PROFESSIONAL',
    });

    let result: unknown;
    http
      .get('https://saludconecta-api-gateway.onrender.com/api/v1/me')
      .subscribe((res) => (result = res));

    const first = controller.expectOne(
      'https://saludconecta-api-gateway.onrender.com/api/v1/me',
    );
    first.flush({ status: 401 }, { status: 401, statusText: 'Unauthorized' });

    const refresh = controller.expectOne(
      'https://saludconecta-api-gateway.onrender.com/api/v1/sessions/refresh',
    );
    refresh.flush({
      accessToken: 'fresh-acc',
      expiresIn: 600,
      refreshToken: 'ref-2',
      role: 'PROFESSIONAL',
    });

    const retried = controller.expectOne(
      'https://saludconecta-api-gateway.onrender.com/api/v1/me',
    );
    expect(retried.request.headers.get('Authorization')).toBe(
      'Bearer fresh-acc',
    );
    retried.flush({ accountId: 'acc-ok' });

    expect(result).toEqual({ accountId: 'acc-ok' });
    expect(storage.tokens()?.accessToken).toBe('fresh-acc');
  });

  it('parses ProblemDetails into ApiError with field errors', () => {
    const err = new HttpErrorResponse({
      status: 400,
      error: {
        type: 'about:blank',
        title: 'Solicitud inválida',
        status: 400,
        detail: 'Uno o más datos no son válidos.',
        correlationId: 'corr-99',
        errors: {
          page: ['La página empieza en 1.'],
        },
      },
    });
    const parsed = parseApiError(err);
    expect(parsed.status).toBe(400);
    expect(parsed.message).toBe('Uno o más datos no son válidos.');
    expect(parsed.correlationId).toBe('corr-99');
    expect(parsed.fieldErrors['page']).toEqual(['La página empieza en 1.']);
  });
});
