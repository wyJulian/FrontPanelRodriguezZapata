import { CurrencyPipe, DatePipe, DecimalPipe } from '@angular/common';
import {
  afterNextRender,
  Component,
  computed,
  inject,
  Injector,
  OnInit,
  signal,
} from '@angular/core';
import { FormArray, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { todayIso } from '../../core/date';
import { DialogService } from '../../core/dialog/dialog.service';
import { errorMessage } from '../../core/http/error-message';
import { fileNameFrom, saveBlob, showInNewTab } from '../../core/http/file';
import {
  BillingStatement,
  ComposeInput,
  PortfolioInvoice,
  RecomposeInput,
} from '../../entities/billing/billing';
import { Client } from '../../entities/client/client';
import { calcTrip, tripTotal } from '../../core/trip-calc';
import {
  TRIP_TYPE_LABELS,
  TRIP_UNIT_LABELS,
  Trip,
  TripType,
  TripUnit,
} from '../../entities/trip/trip';
import { Truck } from '../../entities/truck/truck';
import { Material } from '../../entities/material/material';
import { ChargeType, Worksite } from '../../entities/worksite/worksite';
import { BillingStatementApi, PortfolioApi } from '../../services/billing.api';
import { ClientApi } from '../../services/client.api';
import { PdfApi } from '../../services/pdf.api';
import { PdfAttachment } from '../../shared/ui/pdf-attachment/pdf-attachment';
import { TripApi } from '../../services/trip.api';
import { TruckApi } from '../../services/truck.api';
import { MaterialApi } from '../../services/material.api';
import { WorksiteApi } from '../../services/worksite.api';
import { LockNotice } from '../../shared/ui/lock-notice/lock-notice';
import { RowActions } from '../../shared/ui/row-actions/row-actions';
import { RowSelect } from '../../shared/ui/row-select/row-select';
import { PageHeader } from '../../shared/ui/page-header/page-header';
import { ToastService } from '../../core/notification/toast.service';
import { Skeleton } from '../../shared/ui/skeleton/skeleton';

const orNull = (value: string): string | null => value.trim() || null;

@Component({
  selector: 'app-billing-statements-page',
  imports: [
    Skeleton,
    ReactiveFormsModule,
    CurrencyPipe,
    DatePipe,
    DecimalPipe,
    PageHeader,
    RowActions,
    RowSelect,
    LockNotice,
    PdfAttachment,
  ],
  templateUrl: './billing-statements-page.html',
  styleUrl: './billing-statements-page.css',
})
export class BillingStatementsPage implements OnInit {
  private readonly toast = inject(ToastService);
  private readonly dialogs = inject(DialogService);
  private readonly injector = inject(Injector);
  private readonly fb = inject(FormBuilder);
  private readonly statementApi = inject(BillingStatementApi);
  private readonly tripApi = inject(TripApi);
  private readonly truckApi = inject(TruckApi);
  private readonly clientApi = inject(ClientApi);
  private readonly worksiteApi = inject(WorksiteApi);
  private readonly materialApi = inject(MaterialApi);
  private readonly portfolioApi = inject(PortfolioApi);
  private readonly pdfApi = inject(PdfApi);

  protected readonly typeLabels = TRIP_TYPE_LABELS;
  protected readonly types = Object.keys(TRIP_TYPE_LABELS) as TripType[];
  protected readonly unitLabels = TRIP_UNIT_LABELS;
  protected readonly units = Object.keys(TRIP_UNIT_LABELS) as TripUnit[];

  protected readonly statements = signal<BillingStatement[]>([]);
  protected readonly trips = signal<Trip[]>([]);
  protected readonly trucks = signal<Truck[]>([]);
  protected readonly clients = signal<Client[]>([]);
  protected readonly worksites = signal<Worksite[]>([]);
  protected readonly materials = signal<Material[]>([]);
  protected readonly invoices = signal<PortfolioInvoice[]>([]);
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly pdfBusyId = signal<number | null>(null);
  protected readonly composing = signal(false);
  protected readonly editing = signal<BillingStatement | null>(null);
  protected readonly selectedClient = signal(0);
  protected readonly clientFilter = signal(0);
  protected readonly selected = signal<number[]>([]);

  protected readonly form = this.fb.nonNullable.group({
    clientId: [0, Validators.min(1)],
    date: [todayIso(), Validators.required],
    rows: this.fb.array([this.newRow()]),
  });

  protected get rows(): FormArray {
    return this.form.controls.rows;
  }

  protected readonly clientNames = computed(
    () => new Map(this.clients().map((c) => [c.id, c.name])),
  );
  protected readonly clientWorksites = computed(() =>
    this.worksites().filter((w) => w.clientId === this.selectedClient()),
  );

  protected readonly list = computed(() => {
    const byStatement = new Map<number, { count: number; total: number }>();
    for (const trip of this.trips()) {
      if (trip.billingStatementId === null) continue;
      const current = byStatement.get(trip.billingStatementId) ?? { count: 0, total: 0 };
      byStatement.set(trip.billingStatementId, {
        count: current.count + 1,
        total: current.total + trip.total,
      });
    }
    const invoiceById = new Map(this.invoices().map((i) => [i.id, i]));
    return this.statements()
      .filter((s) => !this.clientFilter() || s.clientId === this.clientFilter())
      .sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id)
      .map((s) => {
        const invoice = s.invoiceId ? invoiceById.get(s.invoiceId) : undefined;
        const state = !s.invoiceId
          ? 'Sin facturar'
          : invoice?.state === 'paid'
            ? 'Pagada'
            : invoice && invoice.paidAmount > 0
              ? 'Abonada'
              : 'Facturada';
        return {
          statement: s,
          count: byStatement.get(s.id)?.count ?? 0,
          total: byStatement.get(s.id)?.total ?? 0,
          state,
          invoice: invoice?.number ?? null,
        };
      });
  });

  ngOnInit(): void {
    void this.init();
  }

  private newRow(previous?: Record<string, unknown>) {
    const row = this.fb.nonNullable.group({
      id: [(previous?.['id'] as number) ?? 0],
      date: [(previous?.['date'] as string) ?? todayIso(), Validators.required],
      truckId: [(previous?.['truckId'] as number) ?? 0, Validators.min(1)],
      worksiteId: [(previous?.['worksiteId'] as number) ?? 0, Validators.min(1)],
      type: [(previous?.['type'] as TripType) ?? ('material' as TripType)],
      material: [(previous?.['material'] as string) ?? '', Validators.required],
      receiptNumber: [(previous?.['receiptNumber'] as string | null) ?? ''],
      dispatchNote: [(previous?.['dispatchNote'] as string | null) ?? ''],
      unit: [(previous?.['unit'] as TripUnit) ?? ('m3' as TripUnit)],
      quantity: [(previous?.['quantity'] as number) ?? 0, Validators.min(0.01)],
      km: [(previous?.['km'] as number | null) ?? 0],
      kmTariff: [(previous?.['kmTariff'] as number) ?? 0],
      pricePerM3: [(previous?.['pricePerM3'] as number) ?? 0],
      tripValue: [(previous?.['tripValue'] as number | null) ?? 0],
    });
    if (!row.controls.worksiteId.value) row.controls.material.disable();
    return row;
  }

  private async init(): Promise<void> {
    try {
      const [trucks, clients, worksites, prices] = await Promise.all([
        firstValueFrom(this.truckApi.getAll()),
        firstValueFrom(this.clientApi.getAll()),
        firstValueFrom(this.worksiteApi.getAll()),
        firstValueFrom(this.materialApi.getAll()),
      ]);
      this.trucks.set(trucks);
      this.clients.set(clients);
      this.worksites.set(worksites);
      this.materials.set(prices);
    } catch (err) {
      this.toast.error(errorMessage(err));
    }
    await this.load();
  }

  private async load(): Promise<void> {
    this.loading.set(true);
    try {
      const [statements, trips, portfolio] = await Promise.all([
        firstValueFrom(this.statementApi.getAll()),
        firstValueFrom(this.tripApi.getAll()),
        firstValueFrom(this.portfolioApi.get()),
      ]);
      this.statements.set(statements);
      this.trips.set(trips);
      this.invoices.set(portfolio.invoices);
    } catch (err) {
      this.toast.error(errorMessage(err));
    } finally {
      this.loading.set(false);
    }
  }

  protected startCompose(): void {
    this.editing.set(null);
    this.form.enable();
    this.selectedClient.set(this.clientFilter());
    this.form.reset({ clientId: this.clientFilter(), date: todayIso() });
    this.rows.clear();
    this.rows.push(this.newRow());
    this.composing.set(true);
    this.focusForm();
  }

  protected startEdit(statement: BillingStatement): void {
    this.editing.set(statement);
    this.selectedClient.set(statement.clientId);
    this.form.enable();
    this.form.reset({
      clientId: statement.clientId,
      date: statement.date,
    });
    this.form.controls.clientId.disable();
    this.rows.clear();
    const own = this.trips()
      .filter((t) => t.billingStatementId === statement.id)
      .sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id);
    for (const trip of own)
      this.rows.push(
        this.newRow({
          ...trip,
          worksiteId: trip.worksiteId ?? 0,
          kmTariff: trip.km
            ? Math.round((trip.pricePerM3 / trip.km) * 100) / 100
            : (this.worksiteById(trip.worksiteId)?.kmTariff ?? 0),
          tripValue: trip.tripValue ?? this.worksiteById(trip.worksiteId)?.tripPrice ?? 0,
        }),
      );
    if (statement.invoiceId) this.form.disable();
    this.composing.set(true);
    this.focusForm();
  }

  protected readonly readOnly = computed(() => !!this.editing()?.invoiceId);

  protected onRowClick(statement: BillingStatement): void {
    if (this.editing()?.id !== statement.id) this.startEdit(statement);
  }

  protected cancelForm(): void {
    this.composing.set(false);
    this.editing.set(null);
  }

  private focusForm(): void {
    afterNextRender(
      () => {
        const title = document.getElementById('relation-title');
        title?.scrollIntoView();
        title?.focus();
      },
      { injector: this.injector },
    );
  }

  protected addRow(): void {
    const last = this.rows.length ? this.rows.at(this.rows.length - 1).getRawValue() : undefined;
    const next = this.newRow(last);
    next.patchValue({ id: 0, receiptNumber: '', dispatchNote: '' });
    this.rows.push(next);
  }

  protected removeRow(index: number): void {
    this.rows.removeAt(index);
  }

  protected changeClient(): void {
    this.selectedClient.set(Number(this.form.getRawValue().clientId));
    for (let i = 0; i < this.rows.length; i++) this.clearWorksite(i);
  }

  private clearWorksite(index: number): void {
    const row = this.rows.at(index);
    row.patchValue({ worksiteId: 0, material: '', km: 0, kmTariff: 0, pricePerM3: 0, tripValue: 0 });
    row.get('material')?.disable();
  }

  protected changeWorksite(index: number): void {
    const row = this.rows.at(index);
    const worksite = this.worksiteById(Number(row.getRawValue().worksiteId));
    row.patchValue({
      material: '',
      km: worksite?.defaultKm ?? 0,
      kmTariff: worksite?.kmTariff ?? 0,
      pricePerM3: 0,
      tripValue: worksite?.tripPrice ?? 0,
    });
    this.applyKmPrice(index);
    if (Number(row.getRawValue().worksiteId) > 0) row.get('material')?.enable();
    else row.get('material')?.disable();
  }

  protected materialsFor(index: number): string[] {
    const { worksiteId, material } = this.rows.at(index).getRawValue();
    const names = new Set(
      this.materials()
        .filter((p) => p.worksiteId === Number(worksiteId))
        .map((p) => p.name),
    );
    if (material) names.add(material);
    return [...names].sort((a, b) => a.localeCompare(b));
  }

  protected changeTruck(index: number): void {
    const row = this.rows.at(index);
    const truck = this.trucks().find((t) => t.id === Number(row.value.truckId));
    if (truck && row.getRawValue().unit === 'm3') row.patchValue({ quantity: truck.bedCapacityM3 });
  }

  private worksiteById(id: number | null): Worksite | undefined {
    return this.worksites().find((w) => w.id === id);
  }

  private chargeTypeOf(index: number): ChargeType | undefined {
    return this.worksiteById(Number(this.rows.at(index).getRawValue().worksiteId))?.chargeType;
  }

  protected isKmRow(index: number): boolean {
    return this.chargeTypeOf(index) === 'km';
  }

  protected isTripRow(index: number): boolean {
    return this.chargeTypeOf(index) === 'trip';
  }

  protected hasKmRows(): boolean {
    return this.rows.controls.some((_row, i) => this.isKmRow(i));
  }

  protected applyKmPrice(index: number): void {
    if (!this.isKmRow(index)) return;
    const row = this.rows.at(index);
    const { km, kmTariff } = row.getRawValue();
    row.patchValue({ pricePerM3: Math.round(Number(km) * Number(kmTariff) * 100) / 100 });
  }

  protected calc(index: number) {
    const r = this.rows.at(index).getRawValue();
    const worksite = this.worksiteById(Number(r.worksiteId));
    const material = this.materials().find(
      (p) =>
        p.worksiteId === Number(r.worksiteId) &&
        p.name.toLowerCase() === r.material.trim().toLowerCase(),
    );
    return calcTrip(worksite, material, r.unit, r.quantity, r.km ?? 0);
  }

  protected applyListPrice(index: number): void {
    if (this.isKmRow(index)) return this.applyKmPrice(index);
    const price = this.calc(index).defaultPrice;
    if (price !== undefined) this.rows.at(index).patchValue({ pricePerM3: price });
  }

  protected rowTotal(index: number): number {
    const r = this.rows.at(index).getRawValue();
    if (this.isTripRow(index)) return Number(r.tripValue) || 0;
    return tripTotal(this.calc(index).volume, r.pricePerM3);
  }

  protected grandTotal(): number {
    return this.rows.controls.reduce((sum, _row, i) => sum + this.rowTotal(i), 0);
  }

  protected async save(): Promise<void> {
    if (this.form.controls.clientId.invalid || this.form.controls.date.invalid)
      return this.toast.error('Elige el cliente y la fecha de la relación.');
    if (this.rows.length === 0) return this.toast.error('Agrega al menos un viaje.');
    if (this.rows.invalid)
      return this.toast.error(
        'Cada fila necesita fecha, volqueta, obra, material, cantidad y valor.',
      );
    for (let i = 0; i < this.rows.length; i++) {
      const r = this.rows.at(i).getRawValue();
      if (!(Number(this.isTripRow(i) ? r.tripValue : r.pricePerM3) > 0))
        return this.toast.error(`La fila ${i + 1}: falta el valor.`);
      if (this.isKmRow(i) && !(Number(this.rows.at(i).getRawValue().km) > 0))
        return this.toast.error(`La fila ${i + 1} es de una obra por km: escribe los km.`);
      if (this.calc(i).volume <= 0)
        return this.toast.error(
          `La fila ${i + 1}: el material no tiene densidad para usar toneladas.`,
        );
    }

    const v = this.form.getRawValue();
    const editing = this.editing();
    const input: ComposeInput & RecomposeInput = {
      clientId: Number(v.clientId),
      date: v.date,
      trips: this.rows.controls.map((row, i) => {
        const r = row.getRawValue();
        return {
          id: Number(r.id) || undefined,
          date: r.date,
          truckId: Number(r.truckId),
          worksiteId: Number(r.worksiteId) || null,
          type: r.type,
          receiptNumber: orNull(r.receiptNumber),
          dispatchNote: orNull(r.dispatchNote),
          material: r.material.trim(),
          unit: r.unit,
          quantity: Number(r.quantity),
          km: Number(r.km) > 0 ? Number(r.km) : null,
          pricePerM3: this.isTripRow(i) ? 0 : Number(r.pricePerM3),
          tripValue: this.isTripRow(i) ? Number(r.tripValue) : null,
        };
      }),
    };

    this.saving.set(true);
    try {
      const saved = await firstValueFrom(
        editing ? this.statementApi.recompose(editing.id, input) : this.statementApi.compose(input),
      );
      this.cancelForm();
      this.toast.success(
        `Relación n.º ${saved.number} ${editing ? 'actualizada' : 'guardada'} con ${input.trips.length} viaje${input.trips.length === 1 ? '' : 's'}.`,
      );
      await this.load();
    } catch (err) {
      this.toast.error(errorMessage(err));
    } finally {
      this.saving.set(false);
    }
  }

  protected readonly chosen = computed(() =>
    this.statements()
      .filter((s) => this.selected().includes(s.id))
      .sort((a, b) => a.number - b.number),
  );

  protected readonly mergeIssue = computed(() => {
    if (new Set(this.chosen().map((s) => s.clientId)).size > 1)
      return 'Solo se pueden unir relaciones del mismo cliente.';
    const withPdf = this.chosen().filter((s) => s.hasPdf);
    return withPdf.length
      ? `Para unir, quita primero el PDF de la relación n.º ${withPdf.map((s) => s.number).join(', ')} y adjunta uno nuevo a la relación unida.`
      : null;
  });

  protected toggle(id: number): void {
    this.selected.update((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));
  }

  protected async merge(): Promise<void> {
    const [target, ...others] = this.chosen();
    if (!target || others.length === 0 || this.mergeIssue()) return;
    const names = others.map((s) => `n.º ${s.number}`).join(', ');
    const accepted = await this.dialogs.confirm(
      `Los viajes de las relaciones ${names} pasarán a la n.º ${target.number} y esas relaciones se borrarán. Después adjunta el PDF nuevo a la n.º ${target.number}. No se puede deshacer.`,
      'Unir relaciones',
      true,
      `Unir en la relación n.º ${target.number}`,
    );
    if (!accepted) return;
    try {
      await firstValueFrom(
        this.statementApi.merge(
          target.id,
          others.map((s) => s.id),
        ),
      );
      this.selected.set([]);
      this.toast.success(`Relaciones unidas en la n.º ${target.number}.`);
      await this.load();
    } catch (err) {
      this.toast.error(errorMessage(err));
    }
  }

  protected async exportExcel(statement: BillingStatement): Promise<void> {
    try {
      const response = await firstValueFrom(this.statementApi.excel(statement.id));
      saveBlob(
        response.body!,
        fileNameFrom(
          response.headers.get('Content-Disposition'),
          `Relacion_${statement.number}.xlsx`,
        ),
      );
      this.toast.success(`Excel de la relación n.º ${statement.number} descargado.`);
    } catch {
      this.toast.error('No se pudo generar el Excel. Intenta de nuevo.');
    }
  }

  protected async attachPdf(statement: BillingStatement, file: File): Promise<void> {
    this.pdfBusyId.set(statement.id);
    try {
      await firstValueFrom(this.pdfApi.upload('BillingStatementPdf', statement.id, file));
      this.toast.success(`PDF guardado en la relación n.º ${statement.number}.`);
      await this.load();
    } catch (err) {
      this.toast.error(errorMessage(err));
    } finally {
      this.pdfBusyId.set(null);
    }
  }

  protected async viewPdf(statement: BillingStatement): Promise<void> {
    try {
      await showInNewTab(() =>
        firstValueFrom(this.pdfApi.view('BillingStatementPdf', statement.id)),
      );
    } catch (err) {
      this.toast.error(
        err instanceof Error && err.message === 'blocked'
          ? 'El navegador bloqueó la pestaña. Permite las ventanas emergentes de este sitio.'
          : 'No se encontró el PDF.',
      );
    }
  }

  protected async removePdf(statement: BillingStatement): Promise<void> {
    this.pdfBusyId.set(statement.id);
    try {
      await firstValueFrom(this.pdfApi.remove('BillingStatementPdf', statement.id));
      this.toast.success(`PDF quitado de la relación n.º ${statement.number}.`);
      await this.load();
    } catch (err) {
      this.toast.error(errorMessage(err));
    } finally {
      this.pdfBusyId.set(null);
    }
  }

  protected async remove(statement: BillingStatement): Promise<void> {
    try {
      await firstValueFrom(this.statementApi.delete(statement.id));
      this.toast.success('Relación eliminada junto con sus viajes.');
      await this.load();
    } catch (err) {
      this.toast.error(errorMessage(err));
    }
  }
}
