import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { API_URL } from '../api.config';
import { AuthStore } from './auth.store';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthStore);
  const apiUrl = inject(API_URL);

  const token = auth.token();
  const request = token && req.url.startsWith(apiUrl) ? req.clone({ setHeaders: { Authorization: 'Bearer ' + token } }) : req;

  return next(request).pipe(
    catchError((error: unknown) => {
      const isLogin = req.url.endsWith('/auth/login');
      if (error instanceof HttpErrorResponse && error.status === 401 && !isLogin && token) {
        auth.expire(typeof error.error?.code === 'string' ? error.error.code : 'unknown');
      }
      return throwError(() => error);
    }),
  );
};
