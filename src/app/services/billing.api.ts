import { HttpClient, HttpResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '../core/api.config';
import {
  BillingStatement,
  ClientStatement,
  ClientStatementDetail,
  ComposeInput,
  Invoice,
  InvoicePayment,
  InvoicePaymentInput,
  IssueInvoiceInput,
  Portfolio,
  RecomposeInput,
} from '../entities/billing/billing';
import { CrudApi } from './crud.api';

@Injectable({ providedIn: 'root' })
export class BillingStatementApi extends CrudApi<BillingStatement, unknown> {
  protected readonly resource = 'BillingStatement';

  compose(input: ComposeInput): Observable<BillingStatement> {
    return this.http.post<BillingStatement>(this.url + '/compose', input);
  }

  excel(id: number): Observable<HttpResponse<Blob>> {
    return this.http.get(this.url + '/' + id + '/excel', {
      responseType: 'blob',
      observe: 'response',
    });
  }

  merge(targetId: number, sourceIds: number[]): Observable<BillingStatement> {
    return this.http.post<BillingStatement>(this.url + '/merge', { targetId, sourceIds });
  }

  recompose(id: number, input: RecomposeInput): Observable<BillingStatement> {
    return this.http.put<BillingStatement>(this.url + '/' + id + '/compose', input);
  }
}

@Injectable({ providedIn: 'root' })
export class InvoiceApi extends CrudApi<Invoice, unknown> {
  protected readonly resource = 'Invoice';

  issue(input: IssueInvoiceInput): Observable<Invoice> {
    return this.http.post<Invoice>(this.url + '/issue', input);
  }

  markPaid(id: number, date: string): Observable<Invoice> {
    return this.http.post<Invoice>(this.url + '/' + id + '/mark-paid', { date });
  }
}

@Injectable({ providedIn: 'root' })
export class InvoicePaymentApi extends CrudApi<InvoicePayment, InvoicePaymentInput> {
  protected readonly resource = 'InvoicePayment';
}

@Injectable({ providedIn: 'root' })
export class PortfolioApi {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = inject(API_URL);

  get(): Observable<Portfolio> {
    return this.http.get<Portfolio>(this.apiUrl + '/Portfolio');
  }

  clients(): Observable<ClientStatement[]> {
    return this.http.get<ClientStatement[]>(this.apiUrl + '/Portfolio/clients');
  }

  client(id: number): Observable<ClientStatementDetail> {
    return this.http.get<ClientStatementDetail>(this.apiUrl + '/Portfolio/clients/' + id);
  }

  clientExcel(id: number): Observable<HttpResponse<Blob>> {
    return this.http.get(this.apiUrl + '/Portfolio/clients/' + id + '/excel', {
      responseType: 'blob',
      observe: 'response',
    });
  }
}
