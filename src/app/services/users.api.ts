import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '../core/api.config';
import { CreateUserInput, UpdateUserInput, User } from '../entities/user/user';

@Injectable({ providedIn: 'root' })
export class UsersApi {
  private readonly http = inject(HttpClient);
  private readonly url = inject(API_URL) + '/users';

  getAll(): Observable<User[]> {
    return this.http.get<User[]>(this.url);
  }

  create(input: CreateUserInput): Observable<User> {
    return this.http.post<User>(this.url, input);
  }

  update(id: number, input: UpdateUserInput): Observable<User> {
    return this.http.put<User>(this.url + '/' + id, input);
  }

  resetPassword(id: number, newPassword: string): Observable<void> {
    return this.http.post<void>(this.url + '/' + id + '/reset-password', { newPassword });
  }
}
