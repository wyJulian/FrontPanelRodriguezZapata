import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { ToastKind, ToastService } from '../../../core/notification/toast.service';

@Component({
  selector: 'app-toast-host',
  imports: [NgTemplateOutlet],
  templateUrl: './toast-host.html',
  styleUrl: './toast-host.css',
})
export class ToastHost {
  protected readonly service = inject(ToastService);

  protected readonly icons: Record<ToastKind, string> = {
    success: '✓',
    info: 'i',
    warning: '!',
    error: '✕',
  };

  protected iconFor(kind: string): string {
    return this.icons[kind as ToastKind];
  }

  protected readonly polite = computed(() =>
    this.service.toasts().filter((t) => t.kind !== 'error'),
  );
  protected readonly alerts = computed(() =>
    this.service.toasts().filter((t) => t.kind === 'error'),
  );
}
