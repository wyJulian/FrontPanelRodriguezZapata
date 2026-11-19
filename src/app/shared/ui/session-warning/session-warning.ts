import { DatePipe } from '@angular/common';
import { Component, computed, effect, ElementRef, inject, signal, viewChild } from '@angular/core';
import { AuthStore } from '../../../core/auth/auth.store';

const WARNING_MS = 2 * 60 * 1000;

@Component({
  selector: 'app-session-warning',
  imports: [DatePipe],
  templateUrl: './session-warning.html',
  styleUrl: './session-warning.css',
})
export class SessionWarning {
  protected readonly auth = inject(AuthStore);
  private readonly box = viewChild<ElementRef<HTMLDialogElement>>('box');
  private dismissed = false;

  protected readonly open = signal(false);
  protected readonly secondsLeft = signal(0);
  protected readonly announcement = signal('');

  protected readonly atLimit = computed(() => {
    const ends = this.auth.sessionEndsAtMs();
    return ends !== null && this.auth.expiresAtMs() >= ends - 5000;
  });

  protected readonly countdown = computed(() => {
    const seconds = this.secondsLeft();
    return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
  });

  constructor() {
    effect((onCleanup) => {
      const expires = this.auth.expiresAtMs();
      if (!this.auth.isLoggedIn() || !expires) return;

      let interval: ReturnType<typeof setInterval> | undefined;
      const tick = (): void => {
        const left = Math.max(0, Math.ceil((expires - Date.now()) / 1000));
        this.secondsLeft.set(left);
        if (this.dismissed) return;
        const reason = this.atLimit()
          ? 'por el límite de duración de la sesión'
          : 'por inactividad';
        if (!this.open()) {
          this.open.set(true);
          this.announcement.set(`Tu sesión se cerrará ${reason} en 2 minutos.`);
        } else if (left === 30) {
          this.announcement.set(`Tu sesión se cerrará ${reason} en 30 segundos.`);
        }
      };
      const timer = setTimeout(
        () => {
          tick();
          interval = setInterval(tick, 1000);
        },
        Math.max(expires - WARNING_MS - Date.now(), 0),
      );

      onCleanup(() => {
        clearTimeout(timer);
        clearInterval(interval);
        this.dismissed = false;
        this.open.set(false);
        this.announcement.set('');
      });
    });

    effect(() => {
      const element = this.box()?.nativeElement;
      const show = this.open();
      if (!element) return;
      if (show && !element.open) {
        element.showModal();
        queueMicrotask(() => element.querySelector<HTMLElement>('button.primary')?.focus());
      }
      if (!show && element.open) element.close();
    });
  }

  protected async extend(): Promise<void> {
    await this.auth.refresh();
  }

  protected dismiss(): void {
    this.dismissed = true;
    this.open.set(false);
  }

  protected cancel(event: Event): void {
    event.preventDefault();
    if (this.atLimit()) this.dismiss();
    else void this.extend();
  }
}
