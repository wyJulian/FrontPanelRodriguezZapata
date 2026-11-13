import { Injectable, signal } from '@angular/core';

export type ToastKind = 'success' | 'info' | 'warning' | 'error';

export interface Toast {
  id: number;
  kind: ToastKind;
  message: string;
  duration: number | null;
}

const DURATIONS: Record<ToastKind, number | null> = {
  success: 4000,
  info: 4000,
  warning: 6000,
  error: null,
};

const MAX_VISIBLE = 4;

@Injectable({ providedIn: 'root' })
export class ToastService {
  readonly toasts = signal<Toast[]>([]);

  private nextId = 1;
  private readonly timers = new Map<number, ReturnType<typeof setTimeout>>();

  success(message: string): void {
    this.show('success', message);
  }

  info(message: string): void {
    this.show('info', message);
  }

  warning(message: string): void {
    this.show('warning', message);
  }

  error(message: string): void {
    this.show('error', message);
  }

  dismiss(id: number): void {
    this.stop(id);
    this.toasts.update((list) => list.filter((t) => t.id !== id));
  }

  pause(id: number): void {
    this.stop(id);
  }

  resume(id: number): void {
    const toast = this.toasts().find((t) => t.id === id);
    if (toast) this.start(toast);
  }

  private show(kind: ToastKind, message: string): void {
    const text = message.trim();
    if (!text) return;

    const existing = this.toasts().find((t) => t.kind === kind && t.message === text);
    if (existing) {
      this.start(existing);
      return;
    }

    const toast: Toast = { id: this.nextId++, kind, message: text, duration: DURATIONS[kind] };
    this.toasts.update((list) => [...list, toast].slice(-MAX_VISIBLE));
    this.start(toast);
  }

  private start(toast: Toast): void {
    this.stop(toast.id);
    if (toast.duration === null) return;
    this.timers.set(
      toast.id,
      setTimeout(() => this.dismiss(toast.id), toast.duration),
    );
  }

  private stop(id: number): void {
    clearTimeout(this.timers.get(id));
    this.timers.delete(id);
  }
}
