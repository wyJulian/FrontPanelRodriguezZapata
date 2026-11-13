import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '../core/api.config';
import { Alerts, Calendar, Dashboard, Results, SearchResult } from '../entities/report/report';

@Injectable({ providedIn: 'root' })
export class ReportApi {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = inject(API_URL);

  dashboard(month?: string): Observable<Dashboard> {
    const params = month ? new HttpParams().set('month', month) : undefined;
    return this.http.get<Dashboard>(this.apiUrl + '/Dashboard', { params });
  }

  results(year: number, month?: string): Observable<Results> {
    let params = new HttpParams().set('year', year);
    if (month) params = params.set('month', month);
    return this.http.get<Results>(this.apiUrl + '/Result', { params });
  }

  calendar(month: string): Observable<Calendar> {
    return this.http.get<Calendar>(this.apiUrl + '/Calendar', {
      params: new HttpParams().set('month', month),
    });
  }

  search(q: string): Observable<SearchResult> {
    return this.http.get<SearchResult>(this.apiUrl + '/Search', {
      params: new HttpParams().set('q', q),
    });
  }

  alerts(): Observable<Alerts> {
    return this.http.get<Alerts>(this.apiUrl + '/Alert');
  }
}
