import { CurrencyPipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { currentMonthIso, monthLabel } from '../../core/date';
import { errorMessage } from '../../core/http/error-message';
import { Results } from '../../entities/report/report';
import { ReportApi } from '../../services/report.api';
import { BarChart, BarGroup, BarSeries } from '../../shared/ui/bar-chart/bar-chart';
import { PageHeader } from '../../shared/ui/page-header/page-header';
import { ToastService } from '../../core/notification/toast.service';
import { Skeleton } from '../../shared/ui/skeleton/skeleton';

const MONTH_NUMBERS = Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0'));

@Component({
  selector: 'app-results-page',
  imports: [Skeleton, CurrencyPipe, DecimalPipe, RouterLink, PageHeader, BarChart],
  templateUrl: './results-page.html',
  styleUrl: './results-page.css',
})
export class ResultsPage implements OnInit {
  private readonly toast = inject(ToastService);
  private readonly api = inject(ReportApi);

  protected readonly year = signal(Number(currentMonthIso().slice(0, 4)));
  protected readonly month = signal('');
  protected readonly data = signal<Results | null>(null);
  protected readonly loading = signal(true);

  protected readonly monthOptions = computed(() =>
    MONTH_NUMBERS.map((m) => ({
      value: `${this.year()}-${m}`,
      label: monthLabel(`${this.year()}-${m}`, true),
    })),
  );
  protected readonly label = monthLabel;

  protected readonly series: BarSeries[] = [
    { name: 'Ingresos', tone: 'income' },
    { name: 'Gastos', tone: 'expense' },
  ];

  protected readonly groups = computed<BarGroup[]>(() =>
    (this.data()?.months ?? []).map((m) => ({
      label: monthLabel(m.month),
      values: [m.income, m.expense],
    })),
  );

  protected readonly profit = computed(
    () => (this.data()?.totalIncome ?? 0) - (this.data()?.totalExpense ?? 0),
  );

  protected readonly categories = computed(() => {
    const categories = this.data()?.categories ?? [];
    const total = categories.reduce((sum, c) => sum + c.total, 0) || 1;
    return categories.map((c) => ({
      name: c.category,
      total: c.total,
      share: (c.total / total) * 100,
    }));
  });

  protected readonly scope = computed(() =>
    this.month() ? monthLabel(this.month(), true) : `todo ${this.year()}`,
  );

  ngOnInit(): void {
    void this.load();
  }

  protected setYear(value: string): void {
    const year = Number(value);
    if (!Number.isInteger(year) || year < 2000 || year > 2100) return;
    this.year.set(year);
    this.month.set('');
    void this.load();
  }

  protected setMonth(value: string): void {
    this.month.set(value);
    void this.load();
  }

  private async load(): Promise<void> {
    this.loading.set(true);
    try {
      this.data.set(await firstValueFrom(this.api.results(this.year(), this.month() || undefined)));
    } catch (err) {
      this.toast.error(errorMessage(err));
    } finally {
      this.loading.set(false);
    }
  }

  protected margin(income: number, profit: number): string {
    return income > 0 ? `${((profit / income) * 100).toFixed(0)} %` : '—';
  }

  protected trend(profit: number, previous: number): string {
    if (profit === previous) return '=';
    return profit > previous ? '▲' : '▼';
  }
}
