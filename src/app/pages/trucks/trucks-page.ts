import { DecimalPipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, FormControl, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { DialogService } from '../../core/dialog/dialog.service';
import { errorMessage } from '../../core/http/error-message';
import { Truck, TruckInput } from '../../entities/truck/truck';
import { TruckApi } from '../../services/truck.api';
import { ConfirmButton } from '../../shared/ui/confirm-button/confirm-button';
import { PageHeader } from '../../shared/ui/page-header/page-header';
import { RowSelect } from '../../shared/ui/row-select/row-select';
import { ToastService } from '../../core/notification/toast.service';

type TextKey = Exclude<keyof TruckInput, 'isActive'>;

interface Field {
  key: TextKey;
  label: string;
  type?: 'text' | 'number' | 'date' | 'tel' | 'select';
  step?: string;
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
      { key: 'licensePlate', label: 'Placa *' },
      { key: 'bedCapacityM3', label: 'Cubo (m³) *', type: 'number', step: '0.01' },
      { key: 'currentKm', label: 'Kilometraje actual', type: 'number' },
      { key: 'tiresCheckedDate', label: 'Llantas revisadas el', type: 'date' },
    ],
  },
  {
    title: 'Vehículo',
    fields: [
      { key: 'brand', label: 'Marca' },
      { key: 'line', label: 'Línea' },
      { key: 'model', label: 'Modelo' },
      { key: 'color', label: 'Color' },
      { key: 'serviceType', label: 'Servicio' },
      { key: 'fuelType', label: 'Combustible' },
      { key: 'axles', label: 'Ejes', type: 'select', options: ['4x2', '6x4'] },
      { key: 'payloadTons', label: 'Capacidad (toneladas)', type: 'number', step: '0.01' },
      { key: 'engine', label: 'Motor' },
      { key: 'chassis', label: 'Chasis' },
      { key: 'serialNumber', label: 'Serie' },
      { key: 'engineDisplacement', label: 'Cilindraje' },
      { key: 'transitLicense', label: 'Licencia de tránsito' },
      { key: 'gps', label: 'GPS (proveedor / N.º)' },
    ],
  },
  {
    title: 'Propietario',
    fields: [
      { key: 'owner', label: 'Propietario' },
      { key: 'ownerIdNumber', label: 'CC / NIT' },
      { key: 'affiliatedCompany', label: 'Empresa afiliada' },
      { key: 'ownerPhone', label: 'Teléfono', type: 'tel' },
    ],
  },
  {
    title: 'Conductor',
    fields: [
      { key: 'driverName', label: 'Nombre' },
      { key: 'driverIdNumber', label: 'Cédula' },
      { key: 'driverLicense', label: 'Licencia de conducción' },
      { key: 'driverLicenseCategory', label: 'Categoría' },
      { key: 'driverPhone', label: 'Teléfono', type: 'tel' },
      { key: 'driverEmergencyContact', label: 'Contacto de emergencia' },
    ],
  },
];

const NUMERIC: TextKey[] = ['bedCapacityM3', 'currentKm', 'payloadTons'];
const KEYS = SECTIONS.flatMap((s) => s.fields.map((f) => f.key));

@Component({
  selector: 'app-trucks-page',
  imports: [ReactiveFormsModule, DecimalPipe, PageHeader, ConfirmButton, RowSelect],
  templateUrl: './trucks-page.html',
  styleUrl: './trucks-page.css',
})
export class TrucksPage implements OnInit {
  private readonly toast = inject(ToastService);
  private readonly dialogs = inject(DialogService);
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(TruckApi);
  private readonly router = inject(Router);

  protected readonly sections = SECTIONS;
  protected readonly trucks = signal<Truck[]>([]);
  protected readonly loading = signal(true);
  protected readonly editingId = signal<number | null>(null);

  protected readonly active = new FormControl(true, { nonNullable: true });
  protected readonly form = this.fb.nonNullable.group(Object.fromEntries(KEYS.map((k) => [k, ['']])) as unknown as Record<TextKey, FormControl<string>>);

  ngOnInit(): void {
    void this.load();
  }

  private async load(): Promise<void> {
    this.loading.set(true);
    try {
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
    if (!(Number(value('bedCapacityM3')) > 0)) return this.toast.error('El cubo de la volqueta debe ser mayor que cero.');

    const input = Object.fromEntries(KEYS.map((k) => [k, NUMERIC.includes(k) ? number(k) : value(k) || null])) as unknown as TruckInput;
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
      this.toast.error(errorMessage(err) + ' Si tiene movimientos, márcala como inactiva en lugar de eliminarla.');
    }
  }
}
