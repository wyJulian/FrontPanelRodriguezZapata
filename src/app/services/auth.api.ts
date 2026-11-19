import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '../core/api.config';
import { ChangePasswordInput, LoginInput, LoginResult, Permissions, RecoverPasswordInput, RefreshResult } from '../entities/auth/auth';
import { SessionUser } from '../entities/user/user';

@Injectable({ providedIn: 'root' })
export class AuthApi {
  private readonly http = inject(HttpClient);
  private readonly url = inject(API_URL) + '/auth';

  login(input: LoginInput): Observable<LoginResult> {
    return this.http.post<LoginResult>(this.url + '/login', input);
  }

  logout(): Observable<void> {
    return this.http.post<void>(this.url + '/logout', {});
  }

  me(): Observable<SessionUser> {
    return this.http.get<SessionUser>(this.url + '/me');
  }

  permissions(): Observable<Permissions> {
    return this.http.get<Permissions>(this.url + '/permissions');
  }

  refresh(): Observable<RefreshResult> {
    return this.http.post<RefreshResult>(this.url + '/refresh', {});
  }

  changePassword(input: ChangePasswordInput): Observable<LoginResult> {
    return this.http.post<LoginResult>(this.url + '/change-password', input);
  }

  forgotPassword(email: string): Observable<void> {
    return this.http.post<void>(this.url + '/forgot-password', { email });
  }

  recoverPassword(input: RecoverPasswordInput): Observable<void> {
    return this.http.post<void>(this.url + '/recover-password', input);
  }

  requestEmailConfirmation(): Observable<void> {
    return this.http.post<void>(this.url + '/request-email-confirmation', {});
  }

  confirmEmail(token: string): Observable<void> {
    return this.http.post<void>(this.url + '/confirm-email', { token });
  }

  logoutAll(): Observable<void> {
    return this.http.post<void>(this.url + '/logout-all', {});
  }
}
