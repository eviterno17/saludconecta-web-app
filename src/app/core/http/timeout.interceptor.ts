import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { timeout } from 'rxjs';
import { APP_CONFIG } from '../config/app-config';

export const timeoutInterceptor: HttpInterceptorFn = (req, next) => {
  const config = inject(APP_CONFIG);
  return next(req).pipe(timeout(config.timeoutMs));
};
