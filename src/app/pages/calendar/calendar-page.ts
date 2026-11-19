import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { currentMonthIso, todayIso } from '../../core/date';
import { errorMessage } from '../../core/http/error-message';
import { ToastService } from '../../core/notification/toast.service';
import { Calendar, CalendarEvent, CalendarEventType } from '../../entities/report/report';
import { ReportApi } from '../../services/report.api';
import { PageHeader } from '../../shared/ui/page-header/page-header';
import { Skeleton } from '../../shared/ui/skeleton/skeleton';

const MONTH_NAMES = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
];

const pad = (n: number): string => String(n).padStart(2, '0');

@Component({
  selector: 'app-calendar-page',
  imports: [Skeleton, CurrencyPipe, DatePipe, PageHeader],
  templateUrl: './calendar-page.html',
  styleUrl: './calendar-page.css',
})
export class CalendarPage implements OnInit {
  private readonly toast = inject(ToastService);
  private readonly api = inject(ReportApi);

  protected readonly month = signal(currentMonthIso());
  protected readonly data = signal<Calendar | null>(null);
  protected readonly loading = signal(true);
  protected readonly today = todayIso();

  protected readonly weekdays = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
  protected readonly typeLabels: Record<CalendarEventType, string> = {
    document: 'Documento',
    invoice: 'Cobro',
    payable: 'Pago',
  };

  protected readonly title = computed(() => {
    const [year, month] = this.month().split('-').map(Number);
    return `${MONTH_NAMES[month - 1]} ${year}`;
  });

  protected readonly weeks = computed(() => {
    const [year, month] = this.month().split('-').map(Number);
    const offset = (new Date(year, month - 1, 1).getDay() + 6) % 7;
    const days = new Date(year, month, 0).getDate();
    const byDate = new Map<string, CalendarEvent[]>();
    for (const event of this.data()?.events ?? []) {
      byDate.set(event.date, [...(byDate.get(event.date) ?? []), event]);
    }
    const cells = [
      ...Array.from({ length: offset }, () => null),
      ...Array.from({ length: days }, (_, i) => {
        const iso = `${year}-${pad(month)}-${pad(i + 1)}`;
        return { day: i + 1, iso, events: byDate.get(iso) ?? [] };
      }),
    ];
    while (cells.length % 7 !== 0) cells.push(null);
    return Array.from({ length: cells.length / 7 }, (_, w) => cells.slice(w * 7, w * 7 + 7));
  });

  ngOnInit(): void {
    void this.load();
  }

  protected shift(delta: number): void {
    const [year, month] = this.month().split('-').map(Number);
    const moved = new Date(year, month - 1 + delta, 1);
    this.month.set(`${moved.getFullYear()}-${pad(moved.getMonth() + 1)}`);
    void this.load();
  }

  protected goToday(): void {
    this.month.set(currentMonthIso());
    void this.load();
  }

  protected daysLabel(days: number): string {
    return days === 0 ? 'Hoy' : days === 1 ? 'Mañana' : `En ${days} días`;
  }

  private async load(): Promise<void> {
    this.loading.set(true);
    try {
      this.data.set(await firstValueFrom(this.api.calendar(this.month())));
    } catch (err) {
      this.toast.error(errorMessage(err));
    } finally {
      this.loading.set(false);
    }
  }
}
