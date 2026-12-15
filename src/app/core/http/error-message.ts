import { HttpErrorResponse } from '@angular/common/http';

const STATUS_MESSAGES: Record<number, string> = {
  400: 'Los datos enviados no son válidos. Revísalos e inténtalo de nuevo.',
  401: 'Tu sesión venció. Entra de nuevo.',
  403: 'No tienes permiso para hacer esto.',
  404: 'No se encontró lo que buscabas.',
  413: 'El archivo es demasiado grande.',
  429: 'Hiciste muchas solicitudes seguidas. Espera un momento e inténtalo de nuevo.',
};

export function errorMessage(
  err: unknown,
  fallback = 'No se pudo completar la operación. Inténtalo de nuevo.',
): string {
  if (!(err instanceof HttpErrorResponse)) return fallback;
  if (err.status === 0) return 'Se perdió la conexión. Revisa tu internet e inténtalo de nuevo.';
  if (relatedRecordsMessage(err)) return '';
  if (err.status >= 500) return 'Algo salió mal. Inténtalo de nuevo en un momento.';

  const body = err.error;
  if (typeof body === 'string' && body) return body;
  if (body && typeof body.error === 'string') return body.error;
  if (Array.isArray(body)) {
    const messages = body.map((e) => e?.errorMessage).filter(Boolean);
    if (messages.length) return messages.join(' ');
  }
  if (body && body.errors && typeof body.errors === 'object') {
    const messages = Object.values(body.errors as Record<string, string[]>).flat();
    if (messages.length) return messages.join(' ');
  }
  return STATUS_MESSAGES[err.status] ?? fallback;
}

export function relatedRecordsMessage(err: unknown): string | null {
  if (!(err instanceof HttpErrorResponse) || !Array.isArray(err.error)) return null;
  const failure = err.error.find((e) => e?.errorCode === 'RELATED_RECORDS');
  if (!failure) return null;
  return (
    failure.errorMessage || 'Tiene registros relacionados. Elimínalos o desvincúlalos primero.'
  );
}
