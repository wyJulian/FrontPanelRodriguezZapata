import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { currentMonthIso, todayIso } from '../../core/date';
import { DialogService } from '../../core/dialog/dialog.service';
import { errorMessage } from '../../core/http/error-message';
import { EXPENSE_CATEGORIES, Expense } from '../../entities/expense/expense';
import { Truck } from '../../entities/truck/truck';
import { Worksite } from '../../entities/worksite/worksite';
import { ExpenseApi } from '../../services/expense.api';
import { TruckApi } from '../../services/truck.api';
import { WorksiteApi } from '../../services/worksite.api';
import { RowActions } from '../../shared/ui/row-actions/row-actions';
import { PageHeader } from '../../shared/ui/page-header/page-header';
import { RowSelect } from '../../shared/ui/row-select/row-select';
import { ToastService } from '../../core/notification/toast.service';
import { Skeleton } from '../../shared/ui/skeleton/skeleton';

const orNull = (value: string): string | null => value.trim() || null;
const numberOrNull = (value: number | null): number | null =>
  value === null || String(value) === '' ? null : Number(value);
const partsTotal = (parts: {
  subtotal: number | null;
  tax: number | null;
  withholding: number | null;
  creditNote: number | null;
}): number =>
  Math.round(
    (Number(parts.subtotal) +
      Number(parts.tax) -
      Number(parts.withholding) -
      Number(parts.creditNote)) *
      100,
  ) / 100;

@Component({
  selector: 'app-expenses-page',
  imports: [Skeleton, ReactiveFormsModule, CurrencyPipe, DatePipe, PageHeader, RowActions, RowSelect],
  templateUrl: './expenses-page.html',
  styleUrl: './expenses-page.css',
})
export class ExpensesPage implements OnInit {
  private readonly toast = inject(ToastService);
  private readonly dialogs = inject(DialogService);
  private readonly fb = inject(FormBuilder);
  private readonly expenseApi = inject(ExpenseApi);
  private readonly truckApi = inject(TruckApi);
  private readonly worksiteApi = inject(WorksiteApi);

  protected readonly categories = EXPENSE_CATEGORIES;

  protected readonly expenses = signal<Expense[]>([]);
  protected readonly trucks = signal<Truck[]>([]);
  protected readonly worksites = signal<Worksite[]>([]);
  protected readonly loading = signal(true);
  protected readonly editingId = signal<number | null>(null);

  protected readonly month = signal(currentMonthIso());
  protected readonly truckFilter = signal(-1);
  protected readonly categoryFilter = signal('');

  protected readonly form = this.fb.nonNullable.group({
    date: [todayIso(), Validators.required],
    truckId: [0],
    category: ['Combustible', Validators.required],
    description: [''],
    supplier: [''],
    receiptNumber: [''],
    paymentMethod: [''],
    subtotal: [null as number | null],
    tax: [null as number | null],
    withholding: [null as number | null],
    creditNote: [null as number | null],
    amount: [null as number | null],
    worksiteId: [0],
  });

  protected readonly plates = computed(
    () => new Map(this.trucks().map((t) => [t.id, t.licensePlate])),
  );
  protected readonly worksiteNames = computed(
    () => new Map(this.worksites().map((w) => [w.id, w.name])),
  );

  protected readonly filtered = computed(() =>
    this.expenses()
      .filter(
        (e) =>
          (!this.month() || e.date.startsWith(this.month())) &&
          (this.truckFilter() === -1 || (e.truckId ?? 0) === this.truckFilter()) &&
          (!this.categoryFilter() || e.category === this.categoryFilter()),
      )
      .sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id),
  );

  protected readonly total = computed(() => this.filtered().reduce((sum, e) => sum + e.amount, 0));

  ngOnInit(): void {
    this.startCreate();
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
      this.expenses.set(await firstValueFrom(this.expenseApi.getAll()));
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

  protected async newExpense(): Promise<void> {
    if (await this.canLeave()) this.startCreate();
  }

  protected async cancel(): Promise<void> {
    if (await this.canLeave()) this.startCreate();
  }

  protected async onRowClick(expense: Expense): Promise<void> {
    if (expense.id === this.editingId() || !(await this.canLeave())) return;
    this.startEdit(expense);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  protected startCreate(): void {
    this.editingId.set(0);
    this.form.reset({
      date: todayIso(),
      category: 'Combustible',
    });
  }

  protected startEdit(expense: Expense): void {
    this.editingId.set(expense.id);
    this.form.reset({
      date: expense.date,
      truckId: expense.truckId ?? 0,
      category: expense.category,
      description: expense.description ?? '',
      supplier: expense.supplier ?? '',
      receiptNumber: expense.receiptNumber ?? '',
      paymentMethod: expense.paymentMethod ?? '',
      subtotal: expense.subtotal,
      tax: expense.tax,
      withholding: expense.withholding,
      creditNote: expense.creditNote,
      amount: partsTotal(expense) === expense.amount ? null : expense.amount,
      worksiteId: expense.worksiteId ?? 0,
    });
  }

  protected computedTotal(): number {
    return partsTotal(this.form.getRawValue());
  }

  protected async save(): Promise<void> {
    const v = this.form.getRawValue();
    const amount = numberOrNull(v.amount) ?? this.computedTotal();
    if (this.form.invalid || !(amount > 0))
      return this.toast.error('Completa la fecha, la categoría y un total mayor que cero.');

    const input = {
      date: v.date,
      truckId: Number(v.truckId) || null,
      category: v.category.trim(),
      description: orNull(v.description),
      supplier: orNull(v.supplier),
      receiptNumber: orNull(v.receiptNumber),
      paymentMethod: orNull(v.paymentMethod),
      subtotal: numberOrNull(v.subtotal),
      tax: numberOrNull(v.tax),
      withholding: numberOrNull(v.withholding),
      creditNote: numberOrNull(v.creditNote),
      amount,
      worksiteId: Number(v.worksiteId) || null,
    };

    const id = this.editingId();
    try {
      await firstValueFrom(id ? this.expenseApi.update(id, input) : this.expenseApi.create(input));
      this.startCreate();
      this.toast.success(id ? 'Cambios guardados.' : 'Gasto registrado.');
      await this.load();
    } catch (err) {
      this.toast.error(errorMessage(err));
    }
  }

  protected async remove(expense: Expense): Promise<void> {
    try {
      await firstValueFrom(this.expenseApi.delete(expense.id));
      this.toast.success('Gasto eliminado.');
      await this.load();
    } catch (err) {
      this.toast.error(errorMessage(err));
    }
  }
}
