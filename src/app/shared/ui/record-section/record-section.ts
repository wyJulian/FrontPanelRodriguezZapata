import { inject, Component, computed, input, OnInit, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { DialogService } from '../../../core/dialog/dialog.service';
import { errorMessage } from '../../../core/http/error-message';
import { ConfirmButton } from '../confirm-button/confirm-button';
import { RowSelect } from '../row-select/row-select';
import { ToastService } from '../../../core/notification/toast.service';
import { Skeleton } from '../skeleton/skeleton';

export interface SectionOption {
  value: string;
  label: string;
}

export interface SectionField {
  key: string;
  label: string;
  type?: 'text' | 'number' | 'date' | 'month' | 'select' | 'textarea';
  step?: string;
  required?: boolean;
  suggestions?: string[];
  options?: SectionOption[];
  wide?: boolean;
  hint?: string;
}

export interface SectionColumn {
  label: string;
  value: (row: any) => string;
  num?: boolean;
}

export interface SectionBadge {
  label: string;
  tone: 'ok' | 'warn' | 'bad' | 'off';
}

export interface SectionConfig {
  title: string;
  subtitle?: string;
  emptyText: string;
  fields: () => SectionField[];
  columns: SectionColumn[];
  badge?: (row: any) => SectionBadge | null;
  sort?: (a: any, b: any) => number;
  load: () => Promise<any[]>;
  toForm: (row: any | null) => Record<string, string>;
  save: (id: number | null, values: Record<string, string>) => Promise<void>;
  remove: (id: number) => Promise<void>;
}

@Component({
  selector: 'app-record-section',
  imports: [Skeleton, ReactiveFormsModule, ConfirmButton, RowSelect],
  templateUrl: './record-section.html',
  styleUrl: './record-section.css',
})
export class RecordSection implements OnInit {
  private readonly toast = inject(ToastService);
  private readonly dialogs = inject(DialogService);
  readonly config = input.required<SectionConfig>();

  protected readonly rows = signal<any[]>([]);
  protected readonly loading = signal(true);
  protected readonly editingId = signal<number | null>(null);
  protected readonly form = signal<FormGroup<Record<string, FormControl<string>>>>(
    new FormGroup({}),
  );

  protected readonly sorted = computed(() => {
    const sort = this.config().sort;
    return sort ? [...this.rows()].sort(sort) : this.rows();
  });

  ngOnInit(): void {
    this.form.set(
      new FormGroup(
        Object.fromEntries(
          this.config()
            .fields()
            .map((f) => [f.key, new FormControl('', { nonNullable: true })]),
        ),
      ),
    );
    void this.load();
  }

  protected async load(): Promise<void> {
    this.loading.set(true);
    try {
      this.rows.set(await this.config().load());
    } catch (err) {
      this.toast.error(errorMessage(err));
    } finally {
      this.loading.set(false);
    }
  }

  private async canLeave(): Promise<boolean> {
    if (!this.editingId() || !this.form().dirty) return true;
    return this.dialogs.discardChanges();
  }

  protected async add(): Promise<void> {
    if (await this.canLeave()) this.startCreate();
  }

  protected async cancel(): Promise<void> {
    if (await this.canLeave()) this.editingId.set(null);
  }

  protected async onRowClick(row: any): Promise<void> {
    if (row.id === this.editingId() || !(await this.canLeave())) return;
    this.startEdit(row);
  }

  protected startCreate(): void {
    this.form().reset(this.config().toForm(null));
    this.editingId.set(0);
  }

  protected startEdit(row: any): void {
    this.form().reset(this.config().toForm(row));
    this.editingId.set(row.id);
  }

  protected async save(): Promise<void> {
    const values = this.form().getRawValue();
    const missing = this.config()
      .fields()
      .find((f) => f.required && !values[f.key].trim());
    if (missing) return this.toast.error(`Completa el campo «${missing.label.replace(' *', '')}».`);

    const id = this.editingId();
    try {
      await this.config().save(id || null, values);
      this.editingId.set(null);
      await this.load();
    } catch (err) {
      this.toast.error(err instanceof Error ? err.message : errorMessage(err));
    }
  }

  protected async remove(row: any): Promise<void> {
    try {
      await this.config().remove(row.id);
      await this.load();
    } catch (err) {
      this.toast.error(errorMessage(err));
    }
  }
}
