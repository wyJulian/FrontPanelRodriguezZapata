import {
  Component,
  computed,
  HostListener,
  inject,
  OnDestroy,
  OnInit,
  signal,
} from '@angular/core';
import { NavigationCancel, NavigationEnd, NavigationError, NavigationStart, Router, RouterOutlet } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AuthStore } from '../../core/auth/auth.store';
import { DialogService } from '../../core/dialog/dialog.service';
import { ToastService } from '../../core/notification/toast.service';
import { Alerts } from '../../entities/report/report';
import { ReportApi } from '../../services/report.api';
import { AlertsPanel } from '../../shared/ui/alerts-panel/alerts-panel';
import { DialogHost } from '../../shared/ui/dialog-host/dialog-host';
import { SearchPalette } from '../../shared/ui/search-palette/search-palette';
import { SessionWarning } from '../../shared/ui/session-warning/session-warning';
import { Skeleton } from '../../shared/ui/skeleton/skeleton';
import { ToastHost } from '../../shared/ui/toast-host/toast-host';
import { MENU } from '../menu';
import { Sidebar } from '../sidebar/sidebar';

const EMAIL_PROMPT_KEY = 'pz.emailPrompt';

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
    Skeleton,
  ],
  templateUrl: './shell.html',
  styleUrl: './shell.css',
})
export class Shell implements OnInit, OnDestroy {
  private readonly reports = inject(ReportApi);
  private readonly dialogs = inject(DialogService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  private timer: ReturnType<typeof setInterval> | undefined;
  private navTimer: ReturnType<typeof setTimeout> | undefined;
  private navSub: { unsubscribe(): void } | undefined;

  protected readonly auth = inject(AuthStore);

  protected readonly items = computed(() => MENU.filter((item) => this.auth.canAccess(item.path)));
  protected readonly canSeeAlerts = computed(() => this.auth.canAccess('inicio'));
  protected readonly alerts = signal<Alerts | null>(null);
  protected readonly alertsLoading = signal(false);
  protected readonly alertsOpen = signal(false);
  protected readonly searchOpen = signal(false);
  protected readonly navigating = signal(false);

  ngOnInit(): void {
    this.navSub = this.router.events.subscribe((event) => {
      if (event instanceof NavigationStart) {
        clearTimeout(this.navTimer);
        this.navTimer = setTimeout(() => this.navigating.set(true), 150);
      } else if (event instanceof NavigationEnd || event instanceof NavigationCancel || event instanceof NavigationError) {
        clearTimeout(this.navTimer);
        this.navigating.set(false);
      }
    });
    void this.promptEmailConfirmation();
    void this.loadAlerts();
    this.timer = setInterval(() => void this.loadAlerts(), 5 * 60 * 1000);
  }

  ngOnDestroy(): void {
    clearInterval(this.timer);
    clearTimeout(this.navTimer);
    this.navSub?.unsubscribe();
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

  private async promptEmailConfirmation(): Promise<void> {
    const user = this.auth.user();
    if (!user || user.emailConfirmed || this.promptAlreadyShown()) return;
    const accepted = await this.dialogs.confirm(
      `Tu correo ${user.email} aún no está confirmado. Confirmarlo te permite recuperar tu contraseña si la olvidas. ¿Te enviamos el correo de confirmación ahora?`,
      'Enviar correo',
      false,
      'Confirma tu correo',
      'Más tarde',
    );
    if (!accepted) return;
    const result = await this.auth.requestEmailConfirmation();
    if (result.ok) this.toast.success(result.message);
    else this.toast.error(result.message);
  }

  private promptAlreadyShown(): boolean {
    try {
      if (sessionStorage.getItem(EMAIL_PROMPT_KEY)) return true;
      sessionStorage.setItem(EMAIL_PROMPT_KEY, '1');
    } catch {
      return false;
    }
    return false;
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
