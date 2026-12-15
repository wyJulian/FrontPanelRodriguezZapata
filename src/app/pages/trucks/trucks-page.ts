import { DecimalPipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, FormControl, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { DialogService } from '../../core/dialog/dialog.service';
import { errorMessage } from '../../core/http/error-message';
import { Truck, TruckInput } from '../../entities/truck/truck';
import { TruckApi } from '../../services/truck.api';
import { RowActions } from '../../shared/ui/row-actions/row-actions';
import { PageHeader } from '../../shared/ui/page-header/page-header';
import { RowSelect } from '../../shared/ui/row-select/row-select';
import { ToastService } from '../../core/notification/toast.service';
import { DeleteBlockApi } from '../../services/delete-block.api';
import { Skeleton } from '../../shared/ui/skeleton/skeleton';

type TextKey = Exclude<keyof TruckInput, 'isActive'>;

interface Field {
  key: TextKey;
  label: string;
  type?: 'text' | 'number' | 'date' | 'tel' | 'select';
  step?: string;
  mode?: 'numeric';
  hint?: string;
  max?: number;
  options?: string[];
}

interface Section {
  title: string;
  fields: Field[];
}

const SECTIONS: Section[] = [
  {
    title: 'Datos básicos',
    fields: [
      { key: 'licensePlate', label: 'Placa *', hint: 'ABC123', max: 10 },
      { key: 'bedCapacityM3', label: 'Cubo (m³) *', type: 'number', step: '0.01', hint: '10' },
      { key: 'currentKm', label: 'Kilometraje actual', type: 'number', hint: '150000' },
      { key: 'tiresCheckedDate', label: 'Llantas revisadas el', type: 'date' },
    ],
  },
  {
    title: 'Vehículo',
    fields: [
      { key: 'brand', label: 'Marca', hint: 'Kenworth', max: 50 },
      { key: 'line', label: 'Línea', hint: 'T800', max: 50 },
      { key: 'model', label: 'Modelo', hint: '2015', max: 50 },
      { key: 'color', label: 'Color', hint: 'Blanco', max: 50 },
      { key: 'serviceType', label: 'Servicio', hint: 'Público', max: 50 },
      { key: 'fuelType', label: 'Combustible', hint: 'Diésel', max: 30 },
      { key: 'axles', label: 'Ejes', type: 'select', options: ['4x2', '6x4'] },
      {
        key: 'payloadTons',
        label: 'Capacidad (toneladas)',
        type: 'number',
        step: '0.01',
        hint: '14',
      },
      { key: 'engine', label: 'Motor', hint: 'Cummins ISX', max: 50 },
      { key: 'chassis', label: 'Chasis', hint: '3AKJHHDR1FSGX2345', max: 50 },
      { key: 'serialNumber', label: 'Serie', hint: '12345678', max: 50 },
      { key: 'engineDisplacement', label: 'Cilindraje', hint: '14000', max: 30 },
      { key: 'transitLicense', label: 'Licencia de tránsito', hint: '10012345678', max: 50 },
      { key: 'gps', label: 'GPS (proveedor / N.º)', hint: 'Satrack 123456', max: 50 },
    ],
  },
  {
    title: 'Propietario',
    fields: [
      { key: 'owner', label: 'Propietario', hint: 'Juan Pérez', max: 150 },
      { key: 'ownerIdNumber', label: 'CC / NIT', mode: 'numeric', hint: '1020304050', max: 30 },
      {
        key: 'affiliatedCompany',
        label: 'Empresa afiliada',
        hint: 'Transportes Ejemplo S.A.S.',
        max: 150,
      },
      { key: 'ownerPhone', label: 'Teléfono', type: 'tel', hint: '3101234567', max: 30 },
    ],
  },
  {
    title: 'Conductor',
    fields: [
      { key: 'driverName', label: 'Nombre', hint: 'Carlos Ramírez', max: 150 },
      { key: 'driverIdNumber', label: 'Cédula', mode: 'numeric', hint: '1020304050', max: 30 },
      { key: 'driverLicense', label: 'Licencia de conducción', hint: '1020304050', max: 30 },
      { key: 'driverLicenseCategory', label: 'Categoría', hint: 'C2', max: 10 },
      { key: 'driverPhone', label: 'Teléfono', type: 'tel', hint: '3101234567', max: 30 },
      {
        key: 'driverEmergencyContact',
        label: 'Contacto de emergencia',
        hint: 'María Ramírez - 3207654321',
        max: 30,
      },
    ],
  },
];

const NUMERIC: TextKey[] = ['bedCapacityM3', 'currentKm', 'payloadTons'];
const KEYS = SECTIONS.flatMap((s) => s.fields.map((f) => f.key));

@Component({
  selector: 'app-trucks-page',
  imports: [
    Skeleton,
    ReactiveFormsModule,
    DecimalPipe,
    PageHeader,
    RowActions,
    RowSelect,
  ],
  templateUrl: './trucks-page.html',
  styleUrl: './trucks-page.css',
})
export class TrucksPage implements OnInit {
  private readonly toast = inject(ToastService);
  private readonly deleteBlockApi = inject(DeleteBlockApi);
  private readonly dialogs = inject(DialogService);
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(TruckApi);
  private readonly router = inject(Router);

  protected readonly sections = SECTIONS;
  protected readonly trucks = signal<Truck[]>([]);
  protected readonly loading = signal(true);
  protected readonly blocks = signal(new Map<number, string>());
  protected readonly editingId = signal<number | null>(null);

  protected readonly active = new FormControl(true, { nonNullable: true });
  protected readonly form = this.fb.nonNullable.group(
    Object.fromEntries(KEYS.map((k) => [k, ['']])) as unknown as Record<
      TextKey,
      FormControl<string>
    >,
  );

  ngOnInit(): void {
    void this.load();
  }

  private async load(): Promise<void> {
    this.loading.set(true);
    try {
      this.blocks.set(await firstValueFrom(this.deleteBlockApi.get('Truck')));
      this.trucks.set(await firstValueFrom(this.api.getAll()));
    } catch (err) {
      this.toast.error(errorMessage(err));
    } finally {
      this.loading.set(false);
    }
  }

  protected openSheet(truck: Truck): void {
    void this.router.navigate(['/volquetas', truck.id]);
  }

  protected vehicle(truck: Truck): string {
    return [truck.brand, truck.line, truck.model].filter((x) => x).join(' ') || '—';
  }

  private async canLeave(): Promise<boolean> {
    if (!this.editingId() || !(this.form.dirty || this.active.dirty)) return true;
    return this.dialogs.discardChanges();
  }

  protected async newTruck(): Promise<void> {
    if (await this.canLeave()) this.startCreate();
  }

  protected async cancel(): Promise<void> {
    if (await this.canLeave()) this.editingId.set(null);
  }

  protected async onRowClick(truck: Truck): Promise<void> {
    if (truck.id === this.editingId() || !(await this.canLeave())) return;
    this.startEdit(truck);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  protected startCreate(): void {
    this.editingId.set(0);
    this.form.reset();
    this.active.setValue(true);
  }

  protected startEdit(truck: Truck): void {
    this.editingId.set(truck.id);
    this.form.reset(Object.fromEntries(KEYS.map((k) => [k, String(truck[k] ?? '')])));
    this.active.setValue(truck.isActive);
  }

  protected async save(): Promise<void> {
    const raw = this.form.getRawValue() as Record<TextKey, string | number | null>;
    const value = (key: TextKey): string => String(raw[key] ?? '').trim();
    const number = (key: TextKey): number | null => (value(key) === '' ? null : Number(value(key)));

    if (value('licensePlate') === '') return this.toast.error('Escribe la placa.');
    if (!(Number(value('bedCapacityM3')) > 0))
      return this.toast.error('El cubo de la volqueta debe ser mayor que cero.');

    const input = Object.fromEntries(
      KEYS.map((k) => [k, NUMERIC.includes(k) ? number(k) : value(k) || null]),
    ) as unknown as TruckInput;
    input.licensePlate = value('licensePlate').toUpperCase();
    input.bedCapacityM3 = Number(value('bedCapacityM3'));
    input.isActive = this.active.value;

    const id = this.editingId();
    try {
      await firstValueFrom(id ? this.api.update(id, input) : this.api.create(input));
      this.editingId.set(null);
      this.toast.success(id ? 'Cambios guardados.' : 'Volqueta creada.');
      await this.load();
    } catch (err) {
      this.toast.error(errorMessage(err));
    }
  }

  protected async remove(truck: Truck): Promise<void> {
    try {
      await firstValueFrom(this.api.delete(truck.id));
      this.toast.success('Volqueta eliminada.');
      await this.load();
    } catch (err) {
      this.toast.error(
        errorMessage(err) + ' Si tiene movimientos, márcala como inactiva en lugar de eliminarla.',
      );
    }
  }
}
