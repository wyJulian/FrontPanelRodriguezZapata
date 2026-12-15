import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { todayIso } from '../../core/date';
import { DialogService } from '../../core/dialog/dialog.service';
import { errorMessage } from '../../core/http/error-message';
import {
  AccountPayable,
  PAYABLE_STATE_LABELS,
  PayableState,
} from '../../entities/account-payable/account-payable';
import { EXPENSE_CATEGORIES } from '../../entities/expense/expense';
import { Truck } from '../../entities/truck/truck';
import { Worksite } from '../../entities/worksite/worksite';
import { AccountPayableApi } from '../../services/account-payable.api';
import { TruckApi } from '../../services/truck.api';
import { WorksiteApi } from '../../services/worksite.api';
import { RowActions } from '../../shared/ui/row-actions/row-actions';
import { PageHeader } from '../../shared/ui/page-header/page-header';
import { RowSelect } from '../../shared/ui/row-select/row-select';
import { ToastService } from '../../core/notification/toast.service';
import { Skeleton } from '../../shared/ui/skeleton/skeleton';

const DAY = 86_400_000;
const DEFAULT_TERM_DAYS = 30;
const DUE_SOON_DAYS = 7;

const orNull = (value: string): string | null => value.trim() || null;
const toDay = (iso: string): number => Date.parse(iso.slice(0, 10) + 'T00:00:00Z') / DAY;

const ORDER: Record<PayableState, number> = { overdue: 0, dueSoon: 1, pending: 2, paid: 3 };

@Component({
  selector: 'app-payables-page',
  imports: [Skeleton, ReactiveFormsModule, CurrencyPipe, DatePipe, PageHeader, RowActions, RowSelect],
  templateUrl: './payables-page.html',
  styleUrl: './payables-page.css',
})
export class PayablesPage implements OnInit {
  private readonly toast = inject(ToastService);
  private readonly dialogs = inject(DialogService);
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(AccountPayableApi);
  private readonly truckApi = inject(TruckApi);
  private readonly worksiteApi = inject(WorksiteApi);

  protected readonly categories = EXPENSE_CATEGORIES;
  protected readonly stateLabels = PAYABLE_STATE_LABELS;

  protected readonly payables = signal<AccountPayable[]>([]);
  protected readonly trucks = signal<Truck[]>([]);
  protected readonly worksites = signal<Worksite[]>([]);
  protected readonly loading = signal(true);
  protected readonly editingId = signal<number | null>(null);
  protected readonly payingId = signal<number | null>(null);
  protected readonly stateFilter = signal<'open' | 'paid' | 'all'>('open');
  protected readonly search = signal('');

  protected readonly form = this.fb.nonNullable.group({
    date: [todayIso(), Validators.required],
    truckId: [0],
    category: ['Mantenimiento', Validators.required],
    supplier: ['', Validators.required],
    supplierInvoice: [''],
    description: [''],
    amount: [0, Validators.min(1)],
    termDays: [DEFAULT_TERM_DAYS, Validators.min(0)],
    worksiteId: [0],
  });

  protected readonly payDate = this.fb.nonNullable.control(todayIso(), Validators.required);
  protected readonly payMode = signal<'full' | 'partial'>('full');
  protected readonly payAmount = this.fb.nonNullable.control(0, Validators.min(0.01));

  protected readonly plates = computed(
    () => new Map(this.trucks().map((t) => [t.id, t.licensePlate])),
  );

  protected readonly rows = computed(() => {
    const today = toDay(todayIso());
    const search = this.search().trim().toLowerCase();
    return this.payables()
      .map((p) => {
        const dueDay = toDay(p.date) + (p.termDays ?? 0);
        const days = dueDay - today;
        const state: PayableState =
          p.status === 'paid'
            ? 'paid'
            : days < 0
              ? 'overdue'
              : days <= DUE_SOON_DAYS
                ? 'dueSoon'
                : 'pending';
        return {
          payable: p,
          dueDate: new Date(dueDay * DAY).toISOString().slice(0, 10),
          days,
          state,
        };
      })
      .filter((r) =>
        this.stateFilter() === 'all'
          ? true
          : this.stateFilter() === 'paid'
            ? r.state === 'paid'
            : r.state !== 'paid',
      )
      .filter(
        (r) =>
          !search ||
          [r.payable.supplier, r.payable.supplierInvoice, r.payable.description].some((x) =>
            (x ?? '').toLowerCase().includes(search),
          ),
      )
      .sort((a, b) => ORDER[a.state] - ORDER[b.state] || a.dueDate.localeCompare(b.dueDate));
  });

  protected readonly summary = computed(() => {
    const open = this.rows().filter((r) => r.state !== 'paid');
    return {
      total: open.reduce((sum, r) => sum + r.payable.amount - r.payable.paidAmount, 0),
      overdue: open
        .filter((r) => r.state === 'overdue')
        .reduce((sum, r) => sum + r.payable.amount - r.payable.paidAmount, 0),
      count: open.length,
    };
  });

  ngOnInit(): void {
    void this.init();
  }

  private async init(): Promise<void> {
    try {
      const [trucks, worksites] = await Promise.all([
        firstValueFrom(this.truckApi.getAll()),
        firstValueFrom(this.worksiteApi.getAll()),
      ]);
      this.trucks.set(trucks);
      this.worksites.set(worksites);
    } catch (err) {
      this.toast.error(errorMessage(err));
    }
    await this.load();
  }

  private async load(): Promise<void> {
    this.loading.set(true);
    try {
      this.payables.set(await firstValueFrom(this.api.getAll()));
    } catch (err) {
      this.toast.error(errorMessage(err));
    } finally {
      this.loading.set(false);
    }
  }

  private async canLeave(): Promise<boolean> {
    if (!this.editingId() || !(this.form.dirty)) return true;
    return this.dialogs.discardChanges();
  }

  protected async newPayable(): Promise<void> {
    if (await this.canLeave()) this.startCreate();
  }

  protected async cancel(): Promise<void> {
    if (await this.canLeave()) this.editingId.set(null);
  }

  protected async onRowClick(payable: AccountPayable): Promise<void> {
    if (payable.id === this.editingId() || !(await this.canLeave())) return;
    this.startEdit(payable);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  protected startCreate(): void {
    this.payingId.set(null);
    this.editingId.set(0);
    this.form.controls.amount.enable();
    this.form.reset({ date: todayIso(), category: 'Mantenimiento', termDays: DEFAULT_TERM_DAYS });
  }

  protected startEdit(payable: AccountPayable): void {
    this.payingId.set(null);
    this.editingId.set(payable.id);
    this.form.reset({
      date: payable.date,
      truckId: payable.truckId ?? 0,
      category: payable.category,
      supplier: payable.supplier,
      supplierInvoice: payable.supplierInvoice ?? '',
      description: payable.description ?? '',
      amount: payable.amount,
      termDays: payable.termDays ?? 0,
      worksiteId: payable.worksiteId ?? 0,
    });
    if (payable.paidAmount > 0) this.form.controls.amount.disable();
    else this.form.controls.amount.enable();
  }

  protected startPay(payable: AccountPayable): void {
    this.editingId.set(null);
    this.payDate.setValue(todayIso());
    this.payMode.set('full');
    this.payAmount.setValue(this.pending(payable));
    this.payingId.set(payable.id);
  }

  protected pending(payable: AccountPayable): number {
    return Math.max(payable.amount - payable.paidAmount, 0);
  }

  protected setPayMode(mode: 'full' | 'partial'): void {
    this.payMode.set(mode);
    const payable = this.payingPayable();
    this.payAmount.setValue(mode === 'full' && payable ? this.pending(payable) : 0);
  }

  protected payingPayable(): AccountPayable | undefined {
    return this.payables().find((p) => p.id === this.payingId());
  }

  protected async save(): Promise<void> {
    if (this.form.invalid)
      return this.toast.error('Completa la fecha, el proveedor y un valor mayor que cero.');

    const v = this.form.getRawValue();
    const id = this.editingId();
    const current = id ? this.payables().find((p) => p.id === id) : undefined;
    const input = {
      date: v.date,
      truckId: Number(v.truckId) || null,
      category: v.category.trim(),
      description: orNull(v.description),
      supplier: v.supplier.trim(),
      supplierInvoice: orNull(v.supplierInvoice),
      amount: Number(v.amount),
      termDays: Number(v.termDays),
      status: current?.status ?? 'pending',
      paidDate: current?.paidDate ?? null,
      expenseId: current?.expenseId ?? null,
      worksiteId: Number(v.worksiteId) || null,
    };

    try {
      await firstValueFrom(id ? this.api.update(id, input) : this.api.create(input));
      this.editingId.set(null);
      this.toast.success(id ? 'Cambios guardados.' : 'Cuenta registrada.');
      await this.load();
    } catch (err) {
      this.toast.error(errorMessage(err));
    }
  }

  protected async confirmPay(): Promise<void> {
    const id = this.payingId();
    if (!id) return;
    if (this.payDate.invalid) return this.toast.error('Elige la fecha del pago.');
    const payable = this.payingPayable();
    const partial = this.payMode() === 'partial';
    const amount = Number(this.payAmount.value);
    if (partial && !(amount > 0)) return this.toast.error('Escribe el monto de la cuota.');
    if (partial && payable && amount > this.pending(payable))
      return this.toast.error('La cuota no puede superar el saldo pendiente.');
    try {
      await firstValueFrom(this.api.pay(id, this.payDate.value, partial ? amount : null));
      this.payingId.set(null);
      this.toast.success(
        partial
          ? 'Cuota registrada. Se creó el gasto por ese monto.'
          : 'Pago registrado. Se creó el gasto correspondiente.',
      );
      await this.load();
    } catch (err) {
      this.toast.error(errorMessage(err));
    }
  }

  protected async remove(payable: AccountPayable): Promise<void> {
    try {
      await firstValueFrom(this.api.delete(payable.id));
      this.toast.success('Cuenta eliminada.');
      await this.load();
    } catch (err) {
      this.toast.error(errorMessage(err));
    }
  }
}
