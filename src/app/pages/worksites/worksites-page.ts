import { CurrencyPipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { DialogService } from '../../core/dialog/dialog.service';
import { errorMessage } from '../../core/http/error-message';
import { Client } from '../../entities/client/client';
import {
  WORKSITE_STATUS_LABELS,
  Worksite,
  WorksitePrice,
  WorksiteStatus,
} from '../../entities/worksite/worksite';
import { ClientApi } from '../../services/client.api';
import { WorksiteApi, WorksitePriceApi } from '../../services/worksite.api';
import { ConfirmButton } from '../../shared/ui/confirm-button/confirm-button';
import { PageHeader } from '../../shared/ui/page-header/page-header';
import { RowSelect } from '../../shared/ui/row-select/row-select';
import { ToastService } from '../../core/notification/toast.service';
import { Skeleton } from '../../shared/ui/skeleton/skeleton';

const orNull = (value: string): string | null => value.trim() || null;

@Component({
  selector: 'app-worksites-page',
  imports: [Skeleton, ReactiveFormsModule, CurrencyPipe, PageHeader, ConfirmButton, RowSelect],
  templateUrl: './worksites-page.html',
  styleUrl: './worksites-page.css',
})
export class WorksitesPage implements OnInit {
  private readonly toast = inject(ToastService);
  private readonly dialogs = inject(DialogService);
  private readonly fb = inject(FormBuilder);
  private readonly worksiteApi = inject(WorksiteApi);
  private readonly priceApi = inject(WorksitePriceApi);
  private readonly clientApi = inject(ClientApi);

  protected readonly statuses = Object.keys(WORKSITE_STATUS_LABELS) as WorksiteStatus[];
  protected readonly statusLabels = WORKSITE_STATUS_LABELS;

  protected readonly clients = signal<Client[]>([]);
  protected readonly worksites = signal<Worksite[]>([]);
  protected readonly prices = signal<WorksitePrice[]>([]);
  protected readonly clientFilter = signal(0);
  protected readonly loading = signal(true);
  protected readonly editingId = signal<number | null>(null);
  protected readonly pricesOf = signal<Worksite | null>(null);
  protected readonly editingPriceId = signal<number | null>(null);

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
  });

  protected readonly priceForm = this.fb.nonNullable.group({
    material: ['', [Validators.required, Validators.maxLength(100)]],
    pricePerM3: [0, Validators.min(0.01)],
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
    this.pricesOf.set(null);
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
    this.form.reset({ clientId: this.clientFilter(), status: 'active' });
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
    });
  }

  protected async save(): Promise<void> {
    if (this.form.invalid)
      return this.toast.error(
        'Elige el cliente, escribe el nombre de la obra y, si pones correo, que sea válido.',
      );
    const v = this.form.getRawValue();
    const input = {
      clientId: Number(v.clientId),
      name: v.name.trim(),
      location: orNull(v.location),
      contact: orNull(v.contact),
      phone: orNull(v.phone),
      email: orNull(v.email),
      status: v.status,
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
      if (this.pricesOf()?.id === worksite.id) this.pricesOf.set(null);
      this.toast.success('Obra eliminada.');
      await this.load();
    } catch (err) {
      this.toast.error(errorMessage(err));
    }
  }

  protected async showPrices(worksite: Worksite): Promise<void> {
    this.pricesOf.set(worksite);
    this.editingPriceId.set(null);
    this.priceForm.reset({ material: '', pricePerM3: 0 });
    await this.loadPrices();
  }

  private async loadPrices(): Promise<void> {
    const worksite = this.pricesOf();
    if (!worksite) return;
    try {
      this.prices.set(await firstValueFrom(this.priceApi.getAll({ worksiteId: worksite.id })));
    } catch (err) {
      this.toast.error(errorMessage(err));
    }
  }

  protected startEditPrice(price: WorksitePrice): void {
    this.editingPriceId.set(price.id);
    this.priceForm.reset({ material: price.material, pricePerM3: price.pricePerM3 });
  }

  protected closePrices(): void {
    this.cancelPrice();
    this.pricesOf.set(null);
  }

  protected cancelPrice(): void {
    this.editingPriceId.set(null);
    this.priceForm.reset({ material: '', pricePerM3: 0 });
  }

  protected async savePrice(): Promise<void> {
    const worksite = this.pricesOf();
    if (!worksite) return;
    if (this.priceForm.invalid)
      return this.toast.error('Escribe el material y un precio por m³ mayor que cero.');
    const v = this.priceForm.getRawValue();
    const input = {
      worksiteId: worksite.id,
      material: v.material.trim(),
      pricePerM3: Number(v.pricePerM3),
    };
    const id = this.editingPriceId();
    try {
      await firstValueFrom(id ? this.priceApi.update(id, input) : this.priceApi.create(input));
      this.toast.success(id ? 'Precio actualizado.' : 'Precio agregado.');
      this.cancelPrice();
      await this.loadPrices();
    } catch (err) {
      this.toast.error(errorMessage(err));
    }
  }

  protected async removePrice(price: WorksitePrice): Promise<void> {
    try {
      await firstValueFrom(this.priceApi.delete(price.id));
      this.toast.success('Precio eliminado.');
      await this.loadPrices();
    } catch (err) {
      this.toast.error(errorMessage(err));
    }
  }
}
