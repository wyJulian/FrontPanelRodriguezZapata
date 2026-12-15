import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { catchError, map, Observable, of } from 'rxjs';
import { API_URL } from '../core/api.config';

export interface DeleteBlock {
  id: number;
  reason: string;
}

export type DeleteBlockResource = 'Client' | 'Worksite' | 'Truck' | 'Material' | 'Page' | 'Role';

@Injectable({ providedIn: 'root' })
export class DeleteBlockApi {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = inject(API_URL);

  get(resource: DeleteBlockResource): Observable<Map<number, string>> {
    return this.http.get<DeleteBlock[]>(`${this.apiUrl}/${resource}/delete-blocks`).pipe(
      map((list) => new Map(list.map((b) => [b.id, b.reason] as [number, string]))),
      catchError(() => of(new Map<number, string>())),
    );
  }
}
