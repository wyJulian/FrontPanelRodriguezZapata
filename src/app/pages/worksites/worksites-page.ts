import { CurrencyPipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { DialogService } from '../../core/dialog/dialog.service';
import { errorMessage } from '../../core/http/error-message';
import { Client } from '../../entities/client/client';
import {
  CHARGE_TYPE_LABELS,
  ChargeType,
  WORKSITE_STATUS_LABELS,
  Worksite,
  WorksiteStatus,
} from '../../entities/worksite/worksite';
import { ClientApi } from '../../services/client.api';
import { WorksiteApi } from '../../services/worksite.api';
import { RowActions } from '../../shared/ui/row-actions/row-actions';
import { PageHeader } from '../../shared/ui/page-header/page-header';
import { RowSelect } from '../../shared/ui/row-select/row-select';
import { ToastService } from '../../core/notification/toast.service';
import { DeleteBlockApi } from '../../services/delete-block.api';
import { Skeleton } from '../../shared/ui/skeleton/skeleton';

const orNull = (value: string): string | null => value.trim() || null;

@Component({
  selector: 'app-worksites-page',
  imports: [
    Skeleton,
    ReactiveFormsModule,
    CurrencyPipe,
    PageHeader,
    RowActions,
    RowSelect,
  ],
  templateUrl: './worksites-page.html',
  styleUrl: './worksites-page.css',
})
export class WorksitesPage implements OnInit {
  private readonly toast = inject(ToastService);
  private readonly deleteBlockApi = inject(DeleteBlockApi);
  private readonly dialogs = inject(DialogService);
  private readonly fb = inject(FormBuilder);
  private readonly worksiteApi = inject(WorksiteApi);
  private readonly clientApi = inject(ClientApi);

  protected readonly statuses = Object.keys(WORKSITE_STATUS_LABELS) as WorksiteStatus[];
  protected readonly statusLabels = WORKSITE_STATUS_LABELS;
  protected readonly chargeTypes = Object.keys(CHARGE_TYPE_LABELS) as ChargeType[];
  protected readonly chargeLabels = CHARGE_TYPE_LABELS;

  protected readonly clients = signal<Client[]>([]);
  protected readonly worksites = signal<Worksite[]>([]);
  protected readonly clientFilter = signal(0);
  protected readonly loading = signal(true);
  protected readonly blocks = signal(new Map<number, string>());
  protected readonly editingId = signal<number | null>(null);

  protected readonly clientNames = computed(
    () => new Map(this.clients().map((c) => [c.id, c.name])),
  );

  protected readonly form = this.fb.nonNullable.group({
    clientId: [0, Validators.min(1)],
    name: ['', [Validators.required, Validators.maxLength(150)]],
    location: [''],
    contact: [''],
    phone: [''],
    email: ['', Validators.email],
    status: ['active' as WorksiteStatus],
    chargeType: ['material' as ChargeType],
    kmTariff: [0],
    defaultKm: [0],
    tripPrice: [0],
  });

  protected readonly chargeType = toSignal(this.form.controls.chargeType.valueChanges, {
    initialValue: 'material' as ChargeType,
  });

  ngOnInit(): void {
    this.startCreate();
    void this.init();
  }

  private async init(): Promise<void> {
    try {
      this.clients.set(await firstValueFrom(this.clientApi.getAll()));
    } catch (err) {
      this.toast.error(errorMessage(err));
    }
    await this.load();
  }

  private async load(): Promise<void> {
    this.loading.set(true);
    try {
      this.blocks.set(await firstValueFrom(this.deleteBlockApi.get('Worksite')));
      this.worksites.set(
        await firstValueFrom(
          this.worksiteApi.getAll({ clientId: this.clientFilter() || undefined }),
        ),
      );
    } catch (err) {
      this.toast.error(errorMessage(err));
    } finally {
      this.loading.set(false);
    }
  }

  protected setFilter(value: string): void {
    this.clientFilter.set(Number(value));
    void this.load();
  }

  private async canLeave(): Promise<boolean> {
    if (!this.editingId() || !this.form.dirty) return true;
    return this.dialogs.discardChanges();
  }

  protected async newWorksite(): Promise<void> {
    if (await this.canLeave()) this.startCreate();
  }

  protected async cancel(): Promise<void> {
    if (await this.canLeave()) this.startCreate();
  }

  protected async onRowClick(worksite: Worksite): Promise<void> {
    if (worksite.id === this.editingId() || !(await this.canLeave())) return;
    this.startEdit(worksite);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  protected startCreate(): void {
    this.editingId.set(0);
    this.form.reset({
      clientId: this.clientFilter(),
      status: 'active',
      chargeType: 'material',
      kmTariff: 0,
      defaultKm: 0,
      tripPrice: 0,
    });
  }

  protected startEdit(worksite: Worksite): void {
    this.editingId.set(worksite.id);
    this.form.reset({
      clientId: worksite.clientId,
      name: worksite.name,
      location: worksite.location ?? '',
      contact: worksite.contact ?? '',
      phone: worksite.phone ?? '',
      email: worksite.email ?? '',
      status: worksite.status,
      chargeType: worksite.chargeType,
      kmTariff: worksite.kmTariff ?? 0,
      defaultKm: worksite.defaultKm ?? 0,
      tripPrice: worksite.tripPrice ?? 0,
    });
  }

  protected async save(): Promise<void> {
    if (this.form.invalid)
      return this.toast.error(
        'Elige el cliente, escribe el nombre de la obra y, si pones correo, que sea válido.',
      );
    const v = this.form.getRawValue();
    if (v.chargeType === 'km' && !(Number(v.kmTariff) > 0))
      return this.toast.error('Escribe la tarifa por km, mayor que cero.');
    if (v.chargeType === 'trip' && !(Number(v.tripPrice) > 0))
      return this.toast.error('Escribe el valor del viaje, mayor que cero.');
    const input = {
      clientId: Number(v.clientId),
      name: v.name.trim(),
      location: orNull(v.location),
      contact: orNull(v.contact),
      phone: orNull(v.phone),
      email: orNull(v.email),
      status: v.status,
      chargeType: v.chargeType,
      kmTariff: v.chargeType === 'km' ? Number(v.kmTariff) : null,
      defaultKm: v.chargeType === 'km' && Number(v.defaultKm) > 0 ? Number(v.defaultKm) : null,
      tripPrice: v.chargeType === 'trip' ? Number(v.tripPrice) : null,
    };
    const id = this.editingId();
    try {
      await firstValueFrom(
        id ? this.worksiteApi.update(id, input) : this.worksiteApi.create(input),
      );
      this.startCreate();
      this.toast.success(id ? 'Cambios guardados.' : 'Obra creada.');
      await this.load();
    } catch (err) {
      this.toast.error(errorMessage(err));
    }
  }

  protected async remove(worksite: Worksite): Promise<void> {
    try {
      await firstValueFrom(this.worksiteApi.delete(worksite.id));
      this.toast.success('Obra eliminada.');
      await this.load();
    } catch (err) {
      this.toast.error(errorMessage(err));
    }
  }
}
