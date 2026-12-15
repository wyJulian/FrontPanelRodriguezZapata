import { CurrencyPipe, DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { currentMonthIso, todayIso } from '../../core/date';
import { DialogService } from '../../core/dialog/dialog.service';
import { errorMessage } from '../../core/http/error-message';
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
import { Worksite } from '../../entities/worksite/worksite';
import { ClientApi } from '../../services/client.api';
import { TripApi } from '../../services/trip.api';
import { TruckApi } from '../../services/truck.api';
import { MaterialApi } from '../../services/material.api';
import { WorksiteApi } from '../../services/worksite.api';
import { LockNotice } from '../../shared/ui/lock-notice/lock-notice';
import { RowActions } from '../../shared/ui/row-actions/row-actions';
import { PageHeader } from '../../shared/ui/page-header/page-header';
import { RowSelect } from '../../shared/ui/row-select/row-select';
import { ToastService } from '../../core/notification/toast.service';
import { Skeleton } from '../../shared/ui/skeleton/skeleton';

const orNull = (value: string): string | null => value.trim() || null;

@Component({
  selector: 'app-trips-page',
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
  ],
  templateUrl: './trips-page.html',
  styleUrl: './trips-page.css',
})
export class TripsPage implements OnInit {
  private readonly toast = inject(ToastService);
  private readonly dialogs = inject(DialogService);
  private readonly fb = inject(FormBuilder);
  private readonly tripApi = inject(TripApi);
  private readonly truckApi = inject(TruckApi);
  private readonly clientApi = inject(ClientApi);
  private readonly worksiteApi = inject(WorksiteApi);
  private readonly materialApi = inject(MaterialApi);

  protected readonly typeLabels = TRIP_TYPE_LABELS;
  protected readonly types = Object.keys(TRIP_TYPE_LABELS) as TripType[];
  protected readonly unitLabels = TRIP_UNIT_LABELS;
  protected readonly units = Object.keys(TRIP_UNIT_LABELS) as TripUnit[];

  protected readonly trips = signal<Trip[]>([]);
  protected readonly trucks = signal<Truck[]>([]);
  protected readonly clients = signal<Client[]>([]);
  protected readonly worksites = signal<Worksite[]>([]);
  protected readonly materials = signal<Material[]>([]);
  protected readonly loading = signal(true);
  protected readonly editingId = signal<number | null>(null);
  protected readonly selectedClient = signal(0);
  protected readonly selectedWorksite = signal(0);

  protected readonly month = signal(currentMonthIso());
  protected readonly truckFilter = signal(0);
  protected readonly clientFilter = signal(0);

  protected readonly form = this.fb.nonNullable.group({
    date: [todayIso(), Validators.required],
    truckId: [0, Validators.min(1)],
    clientId: [0, Validators.min(1)],
    worksiteId: [0, Validators.min(1)],
    type: ['material' as TripType],
    material: ['', Validators.required],
    receiptNumber: [''],
    dispatchNote: [''],
    unit: ['m3' as TripUnit],
    quantity: [0, Validators.min(0.01)],
    km: [0],
    kmTariff: [0],
    pricePerM3: [0],
    tripValue: [0],
  });

  protected readonly plates = computed(
    () => new Map(this.trucks().map((t) => [t.id, t.licensePlate])),
  );
  protected readonly clientNames = computed(
    () => new Map(this.clients().map((c) => [c.id, c.name])),
  );
  protected readonly worksiteNames = computed(
    () => new Map(this.worksites().map((w) => [w.id, w.name])),
  );
  protected readonly clientWorksites = computed(() =>
    this.worksites().filter((w) => w.clientId === this.selectedClient()),
  );
  protected readonly worksitePrices = computed(() =>
    this.materials().filter((p) => p.worksiteId === this.selectedWorksite()),
  );
  protected readonly selectedWorksiteRow = computed(() =>
    this.worksites().find((w) => w.id === this.selectedWorksite()),
  );

  protected readonly filtered = computed(() =>
    this.trips()
      .filter(
        (t) =>
          (!this.month() || t.date.startsWith(this.month())) &&
          (!this.truckFilter() || t.truckId === this.truckFilter()) &&
          (!this.clientFilter() || t.clientId === this.clientFilter()),
      )
      .sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id),
  );

  protected readonly totals = computed(() => {
    const rows = this.filtered();
    return {
      count: rows.length,
      volume: rows.reduce((sum, t) => sum + t.volumeM3, 0),
      total: rows.reduce((sum, t) => sum + t.total, 0),
    };
  });

  ngOnInit(): void {
    void this.init();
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
      this.trips.set(await firstValueFrom(this.tripApi.getAll()));
    } catch (err) {
      this.toast.error(errorMessage(err));
    } finally {
      this.loading.set(false);
    }
  }

  protected references(trip: Trip): string {
    return [trip.receiptNumber, trip.dispatchNote].filter((x) => x).join(' / ') || '—';
  }

  protected readonly editingLinked = computed(() => {
    const trip = this.trips().find((t) => t.id === this.editingId());
    return !!trip && this.isLinked(trip);
  });

  protected isLinked(trip: Trip): boolean {
    return trip.invoiceId !== null || trip.billingStatementId !== null;
  }

  protected isKmWorksite(): boolean {
    return this.selectedWorksiteRow()?.chargeType === 'km';
  }

  protected isTripWorksite(): boolean {
    return this.selectedWorksiteRow()?.chargeType === 'trip';
  }

  protected applyKmPrice(): void {
    if (!this.isKmWorksite()) return;
    const v = this.form.getRawValue();
    this.form.patchValue({
      pricePerM3: Math.round(Number(v.km) * Number(v.kmTariff) * 100) / 100,
    });
  }

  protected calc() {
    const v = this.form.getRawValue();
    const material = this.worksitePrices().find(
      (p) => p.name.toLowerCase() === v.material.trim().toLowerCase(),
    );
    return calcTrip(this.selectedWorksiteRow(), material, v.unit, v.quantity, v.km ?? 0);
  }

  protected total(): number {
    const v = this.form.getRawValue();
    if (this.isTripWorksite()) return Number(v.tripValue) || 0;
    return tripTotal(this.calc().volume, v.pricePerM3);
  }

  private async canLeave(): Promise<boolean> {
    if (!this.editingId() || !this.form.dirty) return true;
    return this.dialogs.discardChanges();
  }

  protected async newTrip(): Promise<void> {
    if (await this.canLeave()) this.startCreate();
  }

  protected async cancel(): Promise<void> {
    if (await this.canLeave()) this.editingId.set(null);
  }

  protected async onRowClick(trip: Trip): Promise<void> {
    if (trip.id === this.editingId() || !(await this.canLeave())) return;
    this.startEdit(trip);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  protected startCreate(): void {
    this.editingId.set(0);
    this.selectedClient.set(this.clientFilter());
    this.selectedWorksite.set(0);
    this.form.reset({
      date: todayIso(),
      clientId: this.clientFilter(),
      truckId: this.truckFilter(),
      type: 'material',
    });
    this.syncMaterial();
    this.applyTruck();
  }

  protected startEdit(trip: Trip): void {
    this.editingId.set(trip.id);
    this.selectedClient.set(trip.clientId);
    this.selectedWorksite.set(trip.worksiteId ?? 0);
    this.form.reset({
      date: trip.date,
      truckId: trip.truckId,
      clientId: trip.clientId,
      worksiteId: trip.worksiteId ?? 0,
      type: trip.type,
      material: trip.material,
      receiptNumber: trip.receiptNumber ?? '',
      dispatchNote: trip.dispatchNote ?? '',
      unit: trip.unit,
      quantity: trip.quantity,
      km: trip.km ?? 0,
      kmTariff: trip.km
        ? Math.round((trip.pricePerM3 / trip.km) * 100) / 100
        : (this.selectedWorksiteRow()?.kmTariff ?? 0),
      pricePerM3: trip.pricePerM3,
      tripValue: trip.tripValue ?? this.selectedWorksiteRow()?.tripPrice ?? 0,
    });
    this.syncMaterial();
  }

  protected applyTruck(): void {
    const truck = this.trucks().find((t) => t.id === Number(this.form.getRawValue().truckId));
    if (truck && this.editingId() === 0 && this.form.getRawValue().unit === 'm3')
      this.form.patchValue({ quantity: truck.bedCapacityM3 });
  }

  protected changeClient(): void {
    this.selectedClient.set(Number(this.form.getRawValue().clientId));
    this.form.patchValue({ worksiteId: 0, material: '', km: 0, kmTariff: 0, pricePerM3: 0, tripValue: 0 });
    this.selectedWorksite.set(0);
    this.syncMaterial();
  }

  protected changeWorksite(): void {
    this.selectedWorksite.set(Number(this.form.getRawValue().worksiteId));
    const worksite = this.selectedWorksiteRow();
    this.form.patchValue({
      material: '',
      km: worksite?.defaultKm ?? 0,
      kmTariff: worksite?.kmTariff ?? 0,
      pricePerM3: 0,
      tripValue: worksite?.tripPrice ?? 0,
    });
    this.applyKmPrice();
    this.syncMaterial();
  }

  private syncMaterial(): void {
    const control = this.form.controls.material;
    if (Number(this.form.getRawValue().worksiteId) > 0) control.enable();
    else control.disable();
  }

  protected materialOptions(): string[] {
    const names = new Set(this.worksitePrices().map((p) => p.name));
    const current = this.form.getRawValue().material;
    if (current) names.add(current);
    return [...names].sort((a, b) => a.localeCompare(b));
  }

  protected applyListPrice(): void {
    if (this.isKmWorksite()) return this.applyKmPrice();
    const price = this.calc().defaultPrice;
    if (price !== undefined) this.form.patchValue({ pricePerM3: price });
  }

  protected async save(): Promise<void> {
    if (this.form.invalid)
      return this.toast.error(
        'Completa la fecha, la volqueta, el cliente, la obra, el material, la cantidad y el precio.',
      );

    const v = this.form.getRawValue();
    if (this.isKmWorksite() && !(Number(v.km) > 0))
      return this.toast.error('Esta obra se cobra por km: escribe los km del viaje.');
    if (this.isTripWorksite() && !(Number(v.tripValue) > 0))
      return this.toast.error('Escribe el valor del viaje, mayor que cero.');
    if (!this.isTripWorksite() && !(Number(v.pricePerM3) > 0))
      return this.toast.error('Escribe el valor por m³, mayor que cero.');
    if (this.calc().volume <= 0)
      return this.toast.error(
        'El material no tiene densidad: regístrala en Materiales para usar toneladas.',
      );
    const input = {
      date: v.date,
      truckId: Number(v.truckId),
      clientId: Number(v.clientId),
      worksiteId: Number(v.worksiteId) || null,
      billingStatementId: null,
      invoiceId: null,
      type: v.type,
      receiptNumber: orNull(v.receiptNumber),
      dispatchNote: orNull(v.dispatchNote),
      material: v.material.trim(),
      unit: v.unit,
      quantity: Number(v.quantity),
      km: Number(v.km) > 0 ? Number(v.km) : null,
      pricePerM3: this.isTripWorksite() ? 0 : Number(v.pricePerM3),
      tripValue: this.isTripWorksite() ? Number(v.tripValue) : null,
    };

    const id = this.editingId();
    try {
      await firstValueFrom(id ? this.tripApi.update(id, input) : this.tripApi.create(input));
      this.editingId.set(null);
      this.toast.success(id ? 'Cambios guardados.' : 'Viaje registrado.');
      await this.load();
    } catch (err) {
      this.toast.error(errorMessage(err));
    }
  }

  protected async remove(trip: Trip): Promise<void> {
    try {
      await firstValueFrom(this.tripApi.delete(trip.id));
      this.toast.success('Viaje eliminado.');
      await this.load();
    } catch (err) {
      this.toast.error(errorMessage(err));
    }
  }
}
