import { CurrencyPipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { DialogService } from '../../core/dialog/dialog.service';
import { errorMessage } from '../../core/http/error-message';
import { ToastService } from '../../core/notification/toast.service';
import { DeleteBlockApi } from '../../services/delete-block.api';
import { Client } from '../../entities/client/client';
import { Material } from '../../entities/material/material';
import { Worksite } from '../../entities/worksite/worksite';
import { ClientApi } from '../../services/client.api';
import { MaterialApi } from '../../services/material.api';
import { WorksiteApi } from '../../services/worksite.api';
import { RowActions } from '../../shared/ui/row-actions/row-actions';
import { PageHeader } from '../../shared/ui/page-header/page-header';
import { RowSelect } from '../../shared/ui/row-select/row-select';
import { Skeleton } from '../../shared/ui/skeleton/skeleton';

@Component({
  selector: 'app-materials-page',
  imports: [
    Skeleton,
    ReactiveFormsModule,
    CurrencyPipe,
    DecimalPipe,
    PageHeader,
    RowActions,
    RowSelect,
  ],
  templateUrl: './materials-page.html',
  styleUrl: './materials-page.css',
})
export class MaterialsPage implements OnInit {
  private readonly toast = inject(ToastService);
  private readonly deleteBlockApi = inject(DeleteBlockApi);
  private readonly dialogs = inject(DialogService);
  private readonly fb = inject(FormBuilder);
  private readonly materialApi = inject(MaterialApi);
  private readonly worksiteApi = inject(WorksiteApi);
  private readonly clientApi = inject(ClientApi);

  protected readonly clients = signal<Client[]>([]);
  protected readonly worksites = signal<Worksite[]>([]);
  protected readonly materials = signal<Material[]>([]);
  protected readonly worksiteFilter = signal(0);
  protected readonly loading = signal(true);
  protected readonly blocks = signal(new Map<number, string>());
  protected readonly editingId = signal<number | null>(null);

  protected readonly form = this.fb.group({
    worksiteId: [0, Validators.min(1)],
    name: ['', [Validators.required, Validators.maxLength(100)]],
    densityTonsPerM3: [null as number | null, [Validators.required, Validators.min(0.001)]],
    pricePerM3: [null as number | null],
  });

  private readonly selectedWorksite = toSignal(this.form.controls.worksiteId.valueChanges, {
    initialValue: 0,
  });

  protected readonly worksiteNames = computed(() => {
    const clients = new Map(this.clients().map((c) => [c.id, c.name]));
    return new Map(
      this.worksites().map((w) => [w.id, `${clients.get(w.clientId) ?? '—'} · ${w.name}`]),
    );
  });

  protected readonly byMaterial = computed(
    () =>
      this.worksites().find((w) => w.id === Number(this.selectedWorksite()))?.chargeType ===
      'material',
  );

  ngOnInit(): void {
    this.startCreate();
    void this.init();
  }

  private async init(): Promise<void> {
    try {
      const [clients, worksites] = await Promise.all([
        firstValueFrom(this.clientApi.getAll()),
        firstValueFrom(this.worksiteApi.getAll()),
      ]);
      this.clients.set(clients);
      this.worksites.set(worksites);
    } catch (err) {
      this.toast.error(errorMessage(err));
    }
    await this.load();
  }

  private async load(): Promise<void> {
    this.loading.set(true);
    try {
      this.blocks.set(await firstValueFrom(this.deleteBlockApi.get('Material')));
      this.materials.set(
        await firstValueFrom(
          this.materialApi.getAll({ worksiteId: this.worksiteFilter() || undefined }),
        ),
      );
    } catch (err) {
      this.toast.error(errorMessage(err));
    } finally {
      this.loading.set(false);
    }
  }

  protected setFilter(value: string): void {
    this.worksiteFilter.set(Number(value));
    void this.load();
  }

  private async canLeave(): Promise<boolean> {
    if (!this.editingId() || !this.form.dirty) return true;
    return this.dialogs.discardChanges();
  }

  protected async newMaterial(): Promise<void> {
    if (await this.canLeave()) this.startCreate();
  }

  protected async cancel(): Promise<void> {
    if (await this.canLeave()) this.startCreate();
  }

  protected async onRowClick(material: Material): Promise<void> {
    if (material.id === this.editingId() || !(await this.canLeave())) return;
    this.startEdit(material);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  protected startCreate(): void {
    this.editingId.set(0);
    this.form.reset({
      worksiteId: this.worksiteFilter(),
      name: '',
      densityTonsPerM3: null,
      pricePerM3: null,
    });
  }

  protected startEdit(material: Material): void {
    this.editingId.set(material.id);
    this.form.reset({
      worksiteId: material.worksiteId,
      name: material.name,
      densityTonsPerM3: material.densityTonsPerM3,
      pricePerM3: material.pricePerM3,
    });
  }

  protected async save(): Promise<void> {
    if (this.form.invalid)
      return this.toast.error('Elige la obra, escribe el material y su densidad mayor que cero.');
    const v = this.form.getRawValue();
    const byMaterial = this.byMaterial();
    if (byMaterial && !(Number(v.pricePerM3) > 0))
      return this.toast.error('Esta obra cobra por material: escribe el valor del m³.');
    const input = {
      worksiteId: Number(v.worksiteId),
      name: (v.name ?? '').trim(),
      densityTonsPerM3: Number(v.densityTonsPerM3),
      pricePerM3: byMaterial ? Number(v.pricePerM3) : null,
    };
    const id = this.editingId();
    try {
      await firstValueFrom(
        id ? this.materialApi.update(id, input) : this.materialApi.create(input),
      );
      this.startCreate();
      this.toast.success(id ? 'Cambios guardados.' : 'Material creado.');
      await this.load();
    } catch (err) {
      this.toast.error(errorMessage(err));
    }
  }

  protected async remove(material: Material): Promise<void> {
    try {
      await firstValueFrom(this.materialApi.delete(material.id));
      this.toast.success('Material eliminado.');
      await this.load();
    } catch (err) {
      this.toast.error(errorMessage(err));
    }
  }
}
