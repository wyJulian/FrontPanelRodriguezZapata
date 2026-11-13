import { HttpErrorResponse } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { errorMessage } from '../http/error-message';
import { LoginResult } from '../../entities/auth/auth';
import { SessionUser } from '../../entities/user/user';
import { AuthApi } from '../../services/auth.api';

const STORAGE_KEY = 'pz.session';
const REFRESH_WINDOW_MS = 3 * 60 * 1000;

const SESSION_NOTICES: Record<string, string> = {
  token_expired: 'Tu sesión se cerró por inactividad. Vuelve a entrar.',
  session_invalid:
    'Tu sesión se cerró (cambio de contraseña, cierre en todos los equipos, cambio de roles o cuenta desactivada). Vuelve a entrar.',
  session_max_age: 'Tu sesión llegó al límite de 7 horas. Vuelve a entrar.',
};
const DEFAULT_NOTICE = 'Tu sesión no es válida. Vuelve a entrar.';

interface StoredSession {
  token: string;
  expiresAt: string;
  sessionEndsAt?: string;
}

@Injectable({ providedIn: 'root' })
export class AuthStore {
  private readonly api = inject(AuthApi);
  private readonly router = inject(Router);
  private expiryTimer: ReturnType<typeof setTimeout> | undefined;
  private refreshing: Promise<void> | null = null;

  readonly expiresAtMs = signal(0);
  readonly sessionEndsAtMs = signal<number | null>(null);
  readonly token = signal<string | null>(null);
  readonly user = signal<SessionUser | null>(null);
  readonly pages = signal<string[]>([]);
  readonly sessionNotice = signal('');
  readonly isLoggedIn = computed(() => this.token() !== null);

  constructor() {
    this.restore();
    document.addEventListener('pointerdown', this.onActivity, { passive: true });
    document.addEventListener('keydown', this.onActivity, { passive: true });
    window.addEventListener('storage', this.onStorage);
  }

  canAccess(route: string): boolean {
    return route === 'ajustes' || this.pages().includes(route);
  }

  async login(email: string, password: string): Promise<void> {
    const result = await firstValueFrom(this.api.login({ email, password }));
    this.setSession(result);
    await this.loadPermissions();
  }

  setSession(result: LoginResult): void {
    this.sessionNotice.set('');
    this.saveToken(result.token, result.expiresAt, result.sessionEndsAt);
    this.user.set(result.user);
  }

  async loadUser(): Promise<boolean> {
    if (this.user()) return true;
    if (!this.token()) return false;
    try {
      const [user, permissions] = await Promise.all([
        firstValueFrom(this.api.me()),
        firstValueFrom(this.api.permissions()),
      ]);
      this.user.set(user);
      this.pages.set(permissions.pages);
      return true;
    } catch {
      this.clear();
      return false;
    }
  }

  clear(): void {
    clearTimeout(this.expiryTimer);
    localStorage.removeItem(STORAGE_KEY);
    this.expiresAtMs.set(0);
    this.sessionEndsAtMs.set(null);
    this.token.set(null);
    this.user.set(null);
    this.pages.set([]);
  }

  logout(): void {
    this.clear();
    void this.router.navigate(['/login']);
  }

  expire(code?: string): void {
    this.clear();
    this.sessionNotice.set(SESSION_NOTICES[code ?? 'token_expired'] ?? DEFAULT_NOTICE);
    void this.router.navigate(['/login']);
  }

  markEmailConfirmed(): void {
    const user = this.user();
    if (user) this.user.set({ ...user, emailConfirmed: true });
  }

  async confirmEmail(token: string): Promise<void> {
    await firstValueFrom(this.api.confirmEmail(token));
    this.markEmailConfirmed();
  }

  async requestEmailConfirmation(): Promise<{ ok: boolean; message: string }> {
    try {
      await firstValueFrom(this.api.requestEmailConfirmation());
      return { ok: true, message: `Te enviamos un correo a ${this.user()?.email}. Ábrelo y pulsa el botón para confirmar.` };
    } catch (err) {
      if (err instanceof HttpErrorResponse && err.status === 429)
        return { ok: false, message: 'Espera un minuto antes de pedir otro correo.' };
      if (err instanceof HttpErrorResponse && err.status === 503)
        return { ok: false, message: 'No se pudo enviar el correo. Inténtalo de nuevo más tarde.' };
      if (err instanceof HttpErrorResponse && err.status === 400) {
        this.markEmailConfirmed();
        return { ok: false, message: 'Tu correo ya está confirmado.' };
      }
      return { ok: false, message: errorMessage(err) };
    }
  }

  async logoutEverywhere(): Promise<void> {
    await firstValueFrom(this.api.logoutAll());
    this.logout();
  }

  private async loadPermissions(): Promise<void> {
    this.pages.set((await firstValueFrom(this.api.permissions())).pages);
  }

  refresh(): Promise<void> {
    this.refreshing ??= firstValueFrom(this.api.refresh())
      .then((result) => this.saveToken(result.token, result.expiresAt, result.sessionEndsAt))
      .catch(() => undefined)
      .finally(() => {
        this.refreshing = null;
      });
    return this.refreshing;
  }

  private readonly onActivity = (): void => {
    if (!this.token()) return;
    const expires = this.expiresAtMs();
    const ends = this.sessionEndsAtMs();
    if (ends !== null && expires >= ends - 5000) return;
    if (expires - Date.now() < REFRESH_WINDOW_MS) void this.refresh();
  };

  private readonly onStorage = (event: StorageEvent): void => {
    if (event.key !== STORAGE_KEY) return;
    if (!event.newValue) {
      this.clear();
      void this.router.navigate(['/login']);
      return;
    }
    try {
      const stored = JSON.parse(event.newValue) as StoredSession;
      this.token.set(stored.token);
      this.scheduleExpiry(stored.expiresAt, stored.sessionEndsAt);
    } catch {
      return;
    }
  };

  private saveToken(token: string, expiresAt: string, sessionEndsAt?: string): void {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ token, expiresAt, sessionEndsAt } satisfies StoredSession),
    );
    this.token.set(token);
    this.scheduleExpiry(expiresAt, sessionEndsAt);
  }

  private restore(): void {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    try {
      const stored = JSON.parse(raw) as StoredSession;
      if (new Date(stored.expiresAt).getTime() > Date.now()) {
        this.token.set(stored.token);
        this.scheduleExpiry(stored.expiresAt, stored.sessionEndsAt);
      } else {
        localStorage.removeItem(STORAGE_KEY);
        this.sessionNotice.set(SESSION_NOTICES['token_expired']);
      }
    } catch {
      localStorage.removeItem(STORAGE_KEY);
    }
  }

  private scheduleExpiry(expiresAt: string, sessionEndsAt?: string): void {
    clearTimeout(this.expiryTimer);
    const expires = new Date(expiresAt).getTime();
    this.expiresAtMs.set(expires);
    this.sessionEndsAtMs.set(sessionEndsAt ? new Date(sessionEndsAt).getTime() : null);
    this.expiryTimer = setTimeout(() => this.expire(), Math.max(expires - Date.now(), 0));
  }
}
