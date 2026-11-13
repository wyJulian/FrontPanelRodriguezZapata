import {
  Component,
  computed,
  HostListener,
  inject,
  OnDestroy,
  OnInit,
  signal,
} from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AuthStore } from '../../core/auth/auth.store';
import { Alerts } from '../../entities/report/report';
import { ReportApi } from '../../services/report.api';
import { AlertsPanel } from '../../shared/ui/alerts-panel/alerts-panel';
import { DialogHost } from '../../shared/ui/dialog-host/dialog-host';
import { SearchPalette } from '../../shared/ui/search-palette/search-palette';
import { SessionWarning } from '../../shared/ui/session-warning/session-warning';
import { ToastHost } from '../../shared/ui/toast-host/toast-host';
import { MENU } from '../menu';
import { Sidebar } from '../sidebar/sidebar';

@Component({
  selector: 'app-shell',
  imports: [
    RouterOutlet,
    Sidebar,
    DialogHost,
    ToastHost,
    SessionWarning,
    AlertsPanel,
    SearchPalette,
  ],
  templateUrl: './shell.html',
  styleUrl: './shell.css',
})
export class Shell implements OnInit, OnDestroy {
  private readonly reports = inject(ReportApi);
  private timer: ReturnType<typeof setInterval> | undefined;

  protected readonly auth = inject(AuthStore);

  protected readonly items = computed(() => MENU.filter((item) => this.auth.canAccess(item.path)));
  protected readonly canSeeAlerts = computed(() => this.auth.canAccess('inicio'));
  protected readonly alerts = signal<Alerts | null>(null);
  protected readonly alertsLoading = signal(false);
  protected readonly alertsOpen = signal(false);
  protected readonly searchOpen = signal(false);

  ngOnInit(): void {
    void this.loadAlerts();
    this.timer = setInterval(() => void this.loadAlerts(), 5 * 60 * 1000);
  }

  ngOnDestroy(): void {
    clearInterval(this.timer);
  }

  @HostListener('document:keydown', ['$event'])
  protected onKeydown(event: KeyboardEvent): void {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      this.searchOpen.set(true);
    }
  }

  protected openAlerts(): void {
    this.alertsOpen.set(true);
    void this.loadAlerts();
  }

  private async loadAlerts(): Promise<void> {
    if (!this.canSeeAlerts()) return;
    this.alertsLoading.set(true);
    try {
      this.alerts.set(await firstValueFrom(this.reports.alerts()));
    } catch {
      return;
    } finally {
      this.alertsLoading.set(false);
    }
  }
}
