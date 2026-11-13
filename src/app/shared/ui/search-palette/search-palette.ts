import {
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  model,
  signal,
  viewChild,
} from '@angular/core';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AuthStore } from '../../../core/auth/auth.store';
import { errorMessage } from '../../../core/http/error-message';
import { ToastService } from '../../../core/notification/toast.service';
import { SearchGroup, SearchItem } from '../../../entities/report/report';
import { ReportApi } from '../../../services/report.api';

interface GroupInfo {
  label: string;
  page: string;
  link: (item: SearchItem) => string[];
}

const GROUPS: Record<string, GroupInfo> = {
  clients: { label: 'Clientes', page: 'clientes', link: () => ['/clientes'] },
  worksites: { label: 'Obras', page: 'obras', link: () => ['/obras'] },
  trucks: { label: 'Volquetas', page: 'volquetas', link: (i) => ['/volquetas', String(i.id)] },
  trips: { label: 'Viajes', page: 'viajes', link: () => ['/viajes'] },
  billingStatements: { label: 'Relaciones', page: 'relaciones', link: () => ['/relaciones'] },
  invoices: { label: 'Facturas', page: 'cartera', link: () => ['/cartera'] },
  expenses: { label: 'Gastos', page: 'gastos', link: () => ['/gastos'] },
  accountsPayable: { label: 'Por pagar', page: 'por-pagar', link: () => ['/por-pagar'] },
};

interface Entry {
  group: string;
  item: SearchItem;
}

@Component({
  selector: 'app-search-palette',
  templateUrl: './search-palette.html',
  styleUrl: './search-palette.css',
})
export class SearchPalette {
  private readonly api = inject(ReportApi);
  private readonly auth = inject(AuthStore);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  readonly open = model(false);

  private readonly box = viewChild.required<ElementRef<HTMLDialogElement>>('box');
  private readonly field = viewChild.required<ElementRef<HTMLInputElement>>('field');
  private timer: ReturnType<typeof setTimeout> | undefined;
  private sequence = 0;

  protected readonly query = signal('');
  protected readonly groups = signal<SearchGroup[]>([]);
  protected readonly loading = signal(false);
  protected readonly searched = signal(false);
  protected readonly active = signal(-1);

  protected readonly visible = computed(() =>
    this.groups().filter((g) => GROUPS[g.group] && this.auth.canAccess(GROUPS[g.group].page)),
  );

  protected readonly entries = computed<Entry[]>(() =>
    this.visible().flatMap((g) => g.items.map((item) => ({ group: g.group, item }))),
  );

  protected readonly status = computed(() => {
    if (this.loading()) return 'Buscando…';
    if (!this.searched()) return '';
    const count = this.entries().length;
    return count === 0
      ? 'Sin resultados.'
      : `${count} resultado${count === 1 ? '' : 's'}. Usa las flechas para moverte y Enter para abrir.`;
  });

  constructor() {
    effect(() => {
      const element = this.box().nativeElement;
      if (this.open() && !element.open) {
        this.reset();
        element.showModal();
        queueMicrotask(() => this.field().nativeElement.focus());
      }
      if (!this.open() && element.open) element.close();
    });
  }

  protected label(group: string): string {
    return GROUPS[group].label;
  }

  protected indexOf(group: string, item: SearchItem): number {
    return this.entries().findIndex((e) => e.group === group && e.item === item);
  }

  protected onInput(value: string): void {
    this.query.set(value);
    clearTimeout(this.timer);
    if (value.trim().length < 2) {
      this.sequence++;
      this.groups.set([]);
      this.active.set(-1);
      this.searched.set(false);
      this.loading.set(false);
      return;
    }
    this.timer = setTimeout(() => void this.run(value.trim()), 250);
  }

  protected onKey(event: KeyboardEvent): void {
    const total = this.entries().length;
    if (event.key === 'ArrowDown' && total > 0) {
      event.preventDefault();
      this.move((this.active() + 1) % total);
    } else if (event.key === 'ArrowUp' && total > 0) {
      event.preventDefault();
      this.move((this.active() - 1 + total) % total);
    } else if (event.key === 'Enter') {
      const entry = this.entries()[this.active()];
      if (entry) {
        event.preventDefault();
        this.choose(entry);
      }
    }
  }

  protected choose(entry: Entry): void {
    this.open.set(false);
    void this.router.navigate(GROUPS[entry.group].link(entry.item));
  }

  protected hover(index: number): void {
    this.active.set(index);
  }

  protected backdrop(event: MouseEvent): void {
    if (event.target === this.box().nativeElement) this.open.set(false);
  }

  private move(index: number): void {
    this.active.set(index);
    document.getElementById('search-option-' + index)?.scrollIntoView({ block: 'nearest' });
  }

  private reset(): void {
    clearTimeout(this.timer);
    this.sequence++;
    this.query.set('');
    this.groups.set([]);
    this.active.set(-1);
    this.searched.set(false);
    this.loading.set(false);
  }

  private async run(text: string): Promise<void> {
    const mine = ++this.sequence;
    this.loading.set(true);
    try {
      const result = await firstValueFrom(this.api.search(text));
      if (mine !== this.sequence) return;
      this.groups.set(result.groups);
      this.searched.set(true);
      this.active.set(this.entries().length > 0 ? 0 : -1);
    } catch (err) {
      if (mine === this.sequence) this.toast.error(errorMessage(err));
    } finally {
      if (mine === this.sequence) this.loading.set(false);
    }
  }
}
