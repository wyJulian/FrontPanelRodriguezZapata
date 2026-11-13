import { HttpErrorResponse } from '@angular/common/http';

export function errorMessage(
  err: unknown,
  fallback = 'No se pudo completar la operación. Inténtalo de nuevo.',
): string {
  if (!(err instanceof HttpErrorResponse)) return fallback;
  if (err.status === 0) return 'No hay conexión con el servidor.';
  if (relatedRecordsMessage(err)) return '';
  if (err.status >= 500) return 'El servidor tuvo un problema. Inténtalo de nuevo en un momento.';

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
  if (body && typeof body.title === 'string') return body.title;
  return fallback;
}

const RELATED_LABELS: Record<string, string> = {
  Trip: 'viajes',
  Expense: 'gastos',
  AccountPayable: 'cuentas por pagar',
  DocumentExpiration: 'documentos con vencimiento',
  Incident: 'novedades',
  Maintenance: 'trabajos mecánicos',
  BillingStatement: 'relaciones',
  BillingStatementWorksite: 'obras ligadas a relaciones',
  MonthlyOperation: 'registros de operación mensual',
  Invoice: 'facturas',
  Worksite: 'obras',
  User: 'cuentas con este rol',
  RolePermission: 'roles con acceso a la página',
};

export function relatedRecordsMessage(err: unknown): string | null {
  if (!(err instanceof HttpErrorResponse) || !Array.isArray(err.error)) return null;
  const failure = err.error.find((e) => e?.errorCode === 'RELATED_RECORDS');
  if (!failure) return null;
  const match = /(\d+) associated (\w+) record/.exec(failure.errorMessage ?? '');
  if (match)
    return `Tiene registros relacionados (${RELATED_LABELS[match[2]] ?? 'registros'}: ${match[1]}). Elimínalos o desvincúlalos primero.`;
  return 'Ya está ligado a una relación o factura. Quita primero la factura o la relación.';
}
