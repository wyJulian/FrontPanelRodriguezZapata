import { CurrencyPipe } from '@angular/common';
import { Component, effect, ElementRef, input, model, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Alerts, MaintenanceAlert } from '../../../entities/report/report';
import { Skeleton } from '../skeleton/skeleton';

@Component({
  selector: 'app-alerts-panel',
  imports: [Skeleton, CurrencyPipe, RouterLink],
  templateUrl: './alerts-panel.html',
  styleUrl: './alerts-panel.css',
})
export class AlertsPanel {
  readonly alerts = input<Alerts | null>(null);
  readonly loading = input(false);
  readonly open = model(false);

  private readonly box = viewChild.required<ElementRef<HTMLDialogElement>>('box');

  constructor() {
    effect(() => {
      const element = this.box().nativeElement;
      if (this.open() && !element.open) element.showModal();
      if (!this.open() && element.open) element.close();
    });
  }

  protected backdrop(event: MouseEvent): void {
    if (event.target === this.box().nativeElement) this.open.set(false);
  }

  protected overdueLabel(days: number): string {
    return `${days} d de atraso`;
  }

  protected dueLabel(days: number): string {
    return days < 0 ? `vencida hace ${-days} d` : days === 0 ? 'vence hoy' : `vence en ${days} d`;
  }

  protected expireLabel(days: number): string {
    return days < 0 ? `vencido hace ${-days} d` : days === 0 ? 'vence hoy' : `vence en ${days} d`;
  }

  protected maintenanceLabel(alert: MaintenanceAlert): string {
    if (alert.overdue) return 'Vencido';
    const parts = [
      alert.kmRemaining !== null ? `faltan ${alert.kmRemaining.toLocaleString('es-CO')} km` : '',
      alert.daysRemaining !== null ? `faltan ${alert.daysRemaining} d` : '',
    ];
    return parts.filter((p) => p).join(' · ') || 'Próximo';
  }
}
