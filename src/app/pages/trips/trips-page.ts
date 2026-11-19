import { CurrencyPipe, DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { currentMonthIso, todayIso } from '../../core/date';
import { DialogService } from '../../core/dialog/dialog.service';
import { errorMessage } from '../../core/http/error-message';
import { Client } from '../../entities/client/client';
import { TRIP_TYPE_LABELS, Trip, TripType } from '../../entities/trip/trip';
import { Truck } from '../../entities/truck/truck';
import { Worksite, WorksitePrice } from '../../entities/worksite/worksite';
import { ClientApi } from '../../services/client.api';
import { TripApi } from '../../services/trip.api';
import { TruckApi } from '../../services/truck.api';
import { WorksiteApi, WorksitePriceApi } from '../../services/worksite.api';
import { ConfirmButton } from '../../shared/ui/confirm-button/confirm-button';
import { PageHeader } from '../../shared/ui/page-header/page-header';
import { RowSelect } from '../../shared/ui/row-select/row-select';
import { ToastService } from '../../core/notification/toast.service';
import { Skeleton } from '../../shared/ui/skeleton/skeleton';

const normalize = (text: string): string =>
  text.normalize('NFD').replace(/[̀-ͯ]/g, '').trim().replace(/\s+/g, ' ').toLowerCase();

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
    ConfirmButton,
    RowSelect,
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
  private readonly priceApi = inject(WorksitePriceApi);

  protected readonly typeLabels = TRIP_TYPE_LABELS;
  protected readonly types = Object.keys(TRIP_TYPE_LABELS) as TripType[];

  protected readonly trips = signal<Trip[]>([]);
  protected readonly trucks = signal<Truck[]>([]);
  protected readonly clients = signal<Client[]>([]);
  protected readonly worksites = signal<Worksite[]>([]);
  protected readonly prices = signal<WorksitePrice[]>([]);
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
    volumeM3: [0, Validators.min(0.01)],
    pricePerM3: [0, Validators.min(0.01)],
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
    this.prices().filter((p) => p.worksiteId === this.selectedWorksite()),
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
        firstValueFrom(this.priceApi.getAll()),
      ]);
      this.trucks.set(trucks);
      this.clients.set(clients);
      this.worksites.set(worksites);
      this.prices.set(prices);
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

  protected isLinked(trip: Trip): boolean {
    return trip.invoiceId !== null || trip.billingStatementId !== null;
  }

  protected listPrice(): number | undefined {
    const material = normalize(this.form.getRawValue().material);
    return this.worksitePrices().find((p) => normalize(p.material) === material)?.pricePerM3;
  }

  protected total(): number {
    const { volumeM3, pricePerM3 } = this.form.getRawValue();
    return Math.round(
      (Math.round(Number(volumeM3) * 100) * Math.round(Number(pricePerM3) * 100)) / 10000,
    );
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
      volumeM3: trip.volumeM3,
      pricePerM3: trip.pricePerM3,
    });
    this.syncMaterial();
  }

  protected applyTruck(): void {
    const truck = this.trucks().find((t) => t.id === Number(this.form.getRawValue().truckId));
    if (truck && this.editingId() === 0) this.form.patchValue({ volumeM3: truck.bedCapacityM3 });
  }

  protected changeClient(): void {
    this.selectedClient.set(Number(this.form.getRawValue().clientId));
    this.form.patchValue({ worksiteId: 0, material: '', pricePerM3: 0 });
    this.selectedWorksite.set(0);
    this.syncMaterial();
  }

  protected changeWorksite(): void {
    this.selectedWorksite.set(Number(this.form.getRawValue().worksiteId));
    this.form.patchValue({ material: '', pricePerM3: 0 });
    this.syncMaterial();
  }

  private syncMaterial(): void {
    const control = this.form.controls.material;
    if (Number(this.form.getRawValue().worksiteId) > 0) control.enable();
    else control.disable();
  }

  protected materialOptions(): string[] {
    const names = new Set(this.worksitePrices().map((p) => p.material));
    const current = this.form.getRawValue().material;
    if (current) names.add(current);
    return [...names].sort((a, b) => a.localeCompare(b));
  }

  protected applyListPrice(): void {
    const price = this.listPrice();
    if (price !== undefined) this.form.patchValue({ pricePerM3: price });
  }

  protected async save(): Promise<void> {
    if (this.form.invalid)
      return this.toast.error(
        'Completa la fecha, la volqueta, el cliente, la obra, el material, el volumen y el precio.',
      );

    const v = this.form.getRawValue();
    const listPrice = this.listPrice();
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
      volumeM3: Number(v.volumeM3),
      pricePerM3: Number(v.pricePerM3),
      isManualPrice: listPrice === undefined || Math.abs(listPrice - Number(v.pricePerM3)) > 0.0001,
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
