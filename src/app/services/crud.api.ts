import { HttpClient, HttpParams } from '@angular/common/http';
import { inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '../core/api.config';

export abstract class CrudApi<T extends { id: number }, TInput> {
  protected readonly http = inject(HttpClient);
  private readonly apiUrl = inject(API_URL);

  protected abstract readonly resource: string;

  protected get url(): string {
    return this.apiUrl + '/' + this.resource;
  }

  getAll(filters: Record<string, string | number | undefined> = {}): Observable<T[]> {
    let params = new HttpParams();
    for (const [key, value] of Object.entries(filters)) {
      if (value !== undefined && value !== '') params = params.set(key, String(value));
    }
    return this.http.get<T[]>(this.url, { params });
  }

  getById(id: number): Observable<T> {
    return this.http.get<T>(this.url + '/' + id);
  }

  create(input: TInput): Observable<T> {
    return this.http.post<T>(this.url, input);
  }

  update(id: number, input: TInput): Observable<T> {
    return this.http.put<T>(this.url + '/' + id, input);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(this.url + '/' + id);
  }
}
