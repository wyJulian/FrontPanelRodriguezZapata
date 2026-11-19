import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AuthStore } from '../../core/auth/auth.store';
import { currentMonthIso, monthLabel } from '../../core/date';
import { errorMessage } from '../../core/http/error-message';
import { Alerts, Dashboard } from '../../entities/report/report';
import { ReportApi } from '../../services/report.api';
import { BarChart, BarGroup, BarSeries } from '../../shared/ui/bar-chart/bar-chart';
import { PageHeader } from '../../shared/ui/page-header/page-header';
import { ToastService } from '../../core/notification/toast.service';
import { Skeleton } from '../../shared/ui/skeleton/skeleton';

const MAX_ALERTS = 4;

@Component({
  selector: 'app-home-page',
  imports: [Skeleton, CurrencyPipe, DatePipe, RouterLink, PageHeader, BarChart],
  templateUrl: './home-page.html',
  styleUrl: './home-page.css',
})
export class HomePage implements OnInit {
  private readonly toast = inject(ToastService);
  private readonly api = inject(ReportApi);
  protected readonly auth = inject(AuthStore);

  protected readonly month = signal(currentMonthIso());
  protected readonly data = signal<Dashboard | null>(null);
  protected readonly alerts = signal<Alerts | null>(null);
  protected readonly loading = signal(true);
  protected readonly maxAlerts = MAX_ALERTS;

  protected readonly series: BarSeries[] = [
    { name: 'Ingresos', tone: 'income' },
    { name: 'Gastos', tone: 'expense' },
  ];

  protected readonly greeting = computed(() => {
    const hour = new Date().getHours();
    return hour < 12 ? 'Buenos días' : hour < 19 ? 'Buenas tardes' : 'Buenas noches';
  });

  protected readonly groups = computed<BarGroup[]>(() =>
    (this.data()?.lastMonths ?? []).map((m) => ({
      label: monthLabel(m.month),
      values: [m.income, m.expense],
    })),
  );

  protected readonly monthTitle = computed(() => monthLabel(this.month(), true));

  ngOnInit(): void {
    void this.load();
  }

  protected setMonth(value: string): void {
    if (!value) return;
    this.month.set(value);
    void this.load();
  }

  private async load(): Promise<void> {
    this.loading.set(true);
    try {
      const [data, alerts] = await Promise.all([
        firstValueFrom(this.api.dashboard(this.month())),
        firstValueFrom(this.api.alerts()),
      ]);
      this.data.set(data);
      this.alerts.set(alerts);
    } catch (err) {
      this.toast.error(errorMessage(err));
    } finally {
      this.loading.set(false);
    }
  }

  protected change(current: number, previous: number): string {
    if (previous === 0) return current === 0 ? 'Sin cambio' : 'Sin mes anterior';
    const pct = ((current - previous) / Math.abs(previous)) * 100;
    return `${pct > 0 ? '+' : ''}${pct.toFixed(0)} % vs mes anterior`;
  }

  protected tone(current: number, previous: number, inverse = false): string {
    if (current === previous) return '';
    return current > previous !== inverse ? 'up' : 'down';
  }

  protected overdueLabel(days: number): string {
    return `${days} d de atraso`;
  }

  protected dueLabel(days: number): string {
    return days < 0 ? `vencida hace ${-days} d` : days === 0 ? 'vence hoy' : `vence en ${days} d`;
  }

  protected maintenanceLabel(alert: {
    overdue: boolean;
    kmRemaining: number | null;
    daysRemaining: number | null;
  }): string {
    if (alert.overdue) return 'Vencido';
    const parts = [
      alert.kmRemaining !== null ? `faltan ${alert.kmRemaining.toLocaleString('es-CO')} km` : '',
      alert.daysRemaining !== null ? `faltan ${alert.daysRemaining} d` : '',
    ];
    return parts.filter((p) => p).join(' · ') || 'Próximo';
  }
}
