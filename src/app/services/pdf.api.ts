import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '../core/api.config';

export type PdfKind = 'BillingStatementPdf' | 'InvoicePdf';

@Injectable({ providedIn: 'root' })
export class PdfApi {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = inject(API_URL);

  upload(kind: PdfKind, id: number, file: File): Observable<unknown> {
    const body = new FormData();
    body.append('file', file, file.name);
    return this.http.put(`${this.apiUrl}/${kind}/${id}`, body);
  }

  view(kind: PdfKind, id: number): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/${kind}/${id}`, { responseType: 'blob' });
  }

  remove(kind: PdfKind, id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${kind}/${id}`);
  }
}
