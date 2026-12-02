import { HttpErrorResponse } from '@angular/common/http';
import { TimeoutError } from 'rxjs';
import { APP_STRINGS } from '../l10n/app-strings';

export interface ProblemDetails {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  instance?: string;
  correlationId?: string;
  errors?: Record<string, string[]>;
}

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly correlationId?: string,
    readonly fieldErrors: Record<string, string[]> = {},
    readonly isTimeout = false,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export function parseApiError(error: unknown): ApiError {
  if (error instanceof ApiError) {
    return error;
  }
  if (error instanceof TimeoutError) {
    return new ApiError(
      'El servidor tardó demasiado en responder. Intente nuevamente.',
      504,
      undefined,
      {},
      true,
    );
  }
  if (error instanceof HttpErrorResponse) {
    const body = error.error as ProblemDetails | null | undefined;
    if (body && typeof body === 'object') {
      const detail = body.detail?.trim() || body.title?.trim();
      const firstFieldMsg = body.errors
        ? Object.values(body.errors).flat()[0]
        : undefined;
      return new ApiError(
        detail || firstFieldMsg || APP_STRINGS.common.genericError,
        body.status ?? error.status,
        body.correlationId,
        body.errors ?? {},
      );
    }
    if (error.status === 0) {
      return new ApiError(
        'No se pudo conectar con el servidor. Verifique su conexión.',
        0,
      );
    }
    return new ApiError(APP_STRINGS.common.genericError, error.status);
  }
  return new ApiError(APP_STRINGS.common.genericError, 0);
}
