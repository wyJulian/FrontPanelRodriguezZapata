import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { DialogService } from '../dialog/dialog.service';
import { relatedRecordsMessage } from './error-message';

export const relatedRecordsInterceptor: HttpInterceptorFn = (req, next) => {
  const dialogs = inject(DialogService);
  return next(req).pipe(
    catchError((err) => {
      const message = relatedRecordsMessage(err);
      if (message) void dialogs.notice(message, 'No se puede eliminar');
      return throwError(() => err);
    }),
  );
};
