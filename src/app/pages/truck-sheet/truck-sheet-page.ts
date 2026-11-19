import { Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { todayIso } from '../../core/date';
import { errorMessage } from '../../core/http/error-message';
import { Truck } from '../../entities/truck/truck';
import {
  DOCUMENT_NAMES,
  MAINTENANCE_TYPE_LABELS,
  MaintenanceType,
  MIN_TREAD_DEPTH_MM,
  SCHEDULED_ACTIVITIES,
  TIRE_CONDITION_LABELS,
  TIRE_POSITIONS_4X2,
  TIRE_POSITIONS_6X4,
  TireCondition,
} from '../../entities/truck/truck-records';
import { CrudApi } from '../../services/crud.api';
import {
  DocumentExpirationApi,
  IncidentApi,
  MaintenanceApi,
  MonthlyOperationApi,
  ScheduledMaintenanceApi,
  TireApi,
} from '../../services/truck-records.api';
import { TruckApi } from '../../services/truck.api';
import { PageHeader } from '../../shared/ui/page-header/page-header';
import { RecordSection, SectionConfig } from '../../shared/ui/record-section/record-section';
import { Skeleton } from '../../shared/ui/skeleton/skeleton';

const DAY = 86_400_000;
const toDay = (iso: string): number => Date.parse(iso.slice(0, 10) + 'T00:00:00Z') / DAY;
const daysFromToday = (iso: string): number => toDay(iso) - toDay(todayIso());
const num = (value: string): number | null => (value.trim() === '' ? null : Number(value));
const text = (value: string): string | null => value.trim() || null;
const date = (iso: string | null): string =>
  iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : '—';
const month = (iso: string): string => `${iso.slice(5, 7)}/${iso.slice(0, 4)}`;
const amount = (value: number | null, digits = 0): string =>
  value === null ? '—' : value.toLocaleString('es-CO', { maximumFractionDigits: digits });

@Component({
  selector: 'app-truck-sheet-page',
  imports: [Skeleton, PageHeader, RecordSection],
  templateUrl: './truck-sheet-page.html',
  styleUrl: './truck-sheet-page.css',
})
export class TruckSheetPage implements OnInit {
  private readonly router = inject(Router);
  private readonly truckApi = inject(TruckApi);
  private readonly documentApi = inject(DocumentExpirationApi);
  private readonly scheduledApi = inject(ScheduledMaintenanceApi);
  private readonly tireApi = inject(TireApi);
  private readonly operationApi = inject(MonthlyOperationApi);
  private readonly incidentApi = inject(IncidentApi);
  private readonly maintenanceApi = inject(MaintenanceApi);
  private readonly truckId = Number(inject(ActivatedRoute).snapshot.paramMap.get('id'));

  protected readonly truck = signal<Truck | null>(null);
  protected readonly error = signal('');

  private async persist(
    api: CrudApi<{ id: number }, unknown>,
    id: number | null,
    input: unknown,
  ): Promise<void> {
    await firstValueFrom(id ? api.update(id, input) : api.create(input));
  }

  protected readonly documents: SectionConfig = {
    title: 'Documentos con vencimiento',
    subtitle: 'SOAT, técnico-mecánica, pólizas y demás documentos de la volqueta.',
    emptyText: 'Todavía no hay documentos registrados.',
    fields: () => [
      { key: 'document', label: 'Documento *', required: true, suggestions: DOCUMENT_NAMES, hint: 'SOAT' },
      { key: 'expirationDate', label: 'Vence el *', type: 'date', required: true },
    ],
    columns: [
      { label: 'Documento', value: (r) => r.document },
      { label: 'Vence', value: (r) => date(r.expirationDate) },
    ],
    badge: (r) => {
      const days = daysFromToday(r.expirationDate);
      if (days < 0) return { label: `Vencido hace ${-days} d`, tone: 'bad' };
      if (days <= 30)
        return { label: days === 0 ? 'Vence hoy' : `Vence en ${days} d`, tone: 'warn' };
      return { label: 'Vigente', tone: 'ok' };
    },
    sort: (a, b) => a.expirationDate.localeCompare(b.expirationDate),
    load: () => firstValueFrom(this.documentApi.getAll({ truckId: this.truckId })),
    toForm: (r) => ({ document: r?.document ?? '', expirationDate: r?.expirationDate ?? '' }),
    save: (id, v) =>
      this.persist(this.documentApi, id, {
        truckId: this.truckId,
        document: v['document'].trim(),
        expirationDate: v['expirationDate'],
      }),
    remove: (id) => firstValueFrom(this.documentApi.delete(id)),
  };

  protected readonly scheduled: SectionConfig = {
    title: 'Mantenimientos programados',
    subtitle:
      'El estado se calcula con el kilometraje actual de la volqueta: próximo si faltan 500 km o 15 días.',
    emptyText: 'Todavía no hay mantenimientos programados.',
    fields: () => [
      {
        key: 'activity',
        label: 'Actividad *',
        required: true,
        suggestions: SCHEDULED_ACTIVITIES,
        wide: true,
      },
      { key: 'intervalKm', label: 'Cada (km)', type: 'number', hint: '10000' },
      { key: 'lastKm', label: 'Último km', type: 'number', hint: '150000' },
      { key: 'nextKm', label: 'Próximo km', type: 'number', hint: '160000' },
      { key: 'date', label: 'Fecha programada', type: 'date' },
      { key: 'notes', label: 'Observaciones', wide: true, hint: 'Ejemplo: revisar en la próxima parada' },
    ],
    columns: [
      { label: 'Actividad', value: (r) => r.activity },
      { label: 'Cada (km)', value: (r) => amount(r.intervalKm), num: true },
      { label: 'Último km', value: (r) => amount(r.lastKm), num: true },
      { label: 'Próximo km', value: (r) => amount(r.nextKm), num: true },
      { label: 'Fecha', value: (r) => date(r.date) },
    ],
    badge: (r) => {
      const km = this.truck()?.currentKm ?? 0;
      const left = km > 0 && r.nextKm !== null ? r.nextKm - km : null;
      const days = r.date ? daysFromToday(r.date) : null;
      if ((left !== null && left <= 0) || (days !== null && days < 0))
        return { label: 'Vencido', tone: 'bad' };
      if ((left !== null && left <= 500) || (days !== null && days <= 15))
        return { label: 'Próximo', tone: 'warn' };
      return r.nextKm !== null || r.date
        ? { label: 'Al día', tone: 'ok' }
        : { label: 'Sin programar', tone: 'off' };
    },
    load: () => firstValueFrom(this.scheduledApi.getAll({ truckId: this.truckId })),
    toForm: (r) => ({
      activity: r?.activity ?? '',
      intervalKm: String(r?.intervalKm ?? ''),
      lastKm: String(r?.lastKm ?? ''),
      nextKm: String(r?.nextKm ?? ''),
      date: r?.date ?? '',
      notes: r?.notes ?? '',
    }),
    save: (id, v) =>
      this.persist(this.scheduledApi, id, {
        truckId: this.truckId,
        activity: v['activity'].trim(),
        intervalKm: num(v['intervalKm']),
        lastKm: num(v['lastKm']),
        nextKm: num(v['nextKm']),
        date: text(v['date']),
        notes: text(v['notes']),
      }),
    remove: (id) => firstValueFrom(this.scheduledApi.delete(id)),
  };

  protected readonly works: SectionConfig = {
    title: 'Trabajos mecánicos',
    subtitle:
      'Al registrar un trabajo con kilometraje se actualiza el de la volqueta y, si eliges la actividad, su mantenimiento programado. Si lo marcas como gasto, aparece en Gastos.',
    emptyText: 'Todavía no hay trabajos mecánicos.',
    fields: () => [
      { key: 'date', label: 'Fecha *', type: 'date', required: true },
      { key: 'km', label: 'Kilometraje', type: 'number', hint: '150000' },
      {
        key: 'type',
        label: 'Tipo *',
        type: 'select',
        required: true,
        options: (Object.keys(MAINTENANCE_TYPE_LABELS) as MaintenanceType[]).map((t) => ({
          value: t,
          label: MAINTENANCE_TYPE_LABELS[t],
        })),
      },
      { key: 'system', label: 'Sistema', hint: 'Frenos' },
      { key: 'description', label: 'Trabajo realizado *', type: 'textarea', required: true, wide: true, hint: 'Cambio de pastillas de freno' },
      { key: 'parts', label: 'Repuestos', hint: 'Pastillas, discos' },
      { key: 'workshop', label: 'Taller', hint: 'Taller Mecánico Los Andes' },
      { key: 'amount', label: 'Valor', type: 'number', hint: '450000' },
      {
        key: 'scheduledActivity',
        label: 'Actividad programada',
        suggestions: SCHEDULED_ACTIVITIES,
      },
      {
        key: 'registerExpense',
        label: 'Registrar como gasto (solo al crear)',
        type: 'select',
        options: [
          { value: 'false', label: 'No' },
          { value: 'true', label: 'Sí' },
        ],
      },
    ],
    columns: [
      { label: 'Fecha', value: (r) => date(r.date) },
      { label: 'Tipo', value: (r) => MAINTENANCE_TYPE_LABELS[r.type as MaintenanceType] },
      { label: 'Sistema', value: (r) => r.system ?? '—' },
      { label: 'Trabajo', value: (r) => r.description },
      { label: 'Km', value: (r) => amount(r.km), num: true },
      { label: 'Valor', value: (r) => amount(r.amount), num: true },
    ],
    badge: (r) => (r.expenseId ? { label: 'En gastos', tone: 'ok' } : null),
    sort: (a, b) => b.date.localeCompare(a.date) || b.id - a.id,
    load: () => firstValueFrom(this.maintenanceApi.getAll({ truckId: this.truckId })),
    toForm: (r) => ({
      date: r?.date ?? todayIso(),
      km: String(r?.km ?? ''),
      type: r?.type ?? 'P',
      system: r?.system ?? '',
      description: r?.description ?? '',
      parts: r?.parts ?? '',
      workshop: r?.workshop ?? '',
      amount: String(r?.amount ?? '0'),
      scheduledActivity: r?.scheduledActivity ?? '',
      registerExpense: 'false',
    }),
    save: (id, v) =>
      this.persist(this.maintenanceApi, id, {
        truckId: this.truckId,
        date: v['date'],
        km: num(v['km']),
        type: v['type'],
        system: text(v['system']),
        description: v['description'].trim(),
        parts: text(v['parts']),
        workshop: text(v['workshop']),
        amount: num(v['amount']) ?? 0,
        scheduledActivity: text(v['scheduledActivity']),
        registerExpense: v['registerExpense'] === 'true',
      }),
    remove: (id) => firstValueFrom(this.maintenanceApi.delete(id)),
  };

  protected readonly tires: SectionConfig = {
    title: 'Llantas',
    subtitle: `Se marca «Cambiar» si el estado es malo o el labrado baja de ${MIN_TREAD_DEPTH_MM} mm (mínimo legal).`,
    emptyText: 'Todavía no hay llantas registradas.',
    fields: () => [
      {
        key: 'position',
        label: 'Posición *',
        required: true,
        suggestions: this.truck()?.axles === '6x4' ? TIRE_POSITIONS_6X4 : TIRE_POSITIONS_4X2,
        wide: true,
      },
      { key: 'brand', label: 'Marca', hint: 'Michelin' },
      {
        key: 'condition',
        label: 'Estado',
        type: 'select',
        options: (Object.keys(TIRE_CONDITION_LABELS) as TireCondition[]).map((c) => ({
          value: c,
          label: TIRE_CONDITION_LABELS[c],
        })),
      },
      { key: 'treadDepthMm', label: 'Labrado (mm)', type: 'number', step: '0.1', hint: '8' },
      { key: 'pressurePsi', label: 'Presión (psi)', type: 'number', hint: '110' },
      { key: 'notes', label: 'Observaciones', wide: true, hint: 'Ejemplo: revisar en la próxima parada' },
    ],
    columns: [
      { label: 'Posición', value: (r) => r.position },
      { label: 'Marca', value: (r) => r.brand ?? '—' },
      { label: 'Labrado (mm)', value: (r) => amount(r.treadDepthMm, 1), num: true },
      { label: 'Presión (psi)', value: (r) => amount(r.pressurePsi), num: true },
    ],
    badge: (r) => {
      if (r.condition === 'P' || (r.treadDepthMm !== null && r.treadDepthMm < MIN_TREAD_DEPTH_MM))
        return { label: 'Cambiar', tone: 'bad' };
      if (r.condition === 'F') return { label: 'Regular', tone: 'warn' };
      return r.condition === 'G'
        ? { label: 'Bueno', tone: 'ok' }
        : { label: 'Sin dato', tone: 'off' };
    },
    load: () => firstValueFrom(this.tireApi.getAll({ truckId: this.truckId })),
    toForm: (r) => ({
      position: r?.position ?? '',
      brand: r?.brand ?? '',
      treadDepthMm: String(r?.treadDepthMm ?? ''),
      pressurePsi: String(r?.pressurePsi ?? ''),
      condition: r?.condition ?? '',
      notes: r?.notes ?? '',
    }),
    save: (id, v) =>
      this.persist(this.tireApi, id, {
        truckId: this.truckId,
        position: v['position'].trim(),
        brand: text(v['brand']),
        treadDepthMm: num(v['treadDepthMm']),
        pressurePsi: num(v['pressurePsi']),
        condition: text(v['condition']) as TireCondition | null,
        notes: text(v['notes']),
      }),
    remove: (id) => firstValueFrom(this.tireApi.delete(id)),
  };

  protected readonly operation: SectionConfig = {
    title: 'Kilometraje y operación por mes',
    subtitle:
      'Un registro por mes. El recorrido y el rendimiento (km por galón) se calculan solos.',
    emptyText: 'Todavía no hay registros mensuales.',
    fields: () => [
      { key: 'month', label: 'Mes *', type: 'month', required: true },
      { key: 'startKm', label: 'Km de inicio', type: 'number', hint: '150000' },
      { key: 'endKm', label: 'Km de fin', type: 'number', hint: '152000' },
      { key: 'gallons', label: 'Combustible (galones)', type: 'number', step: '0.1', hint: '350' },
      { key: 'days', label: 'Días trabajados', type: 'number', hint: '22' },
      { key: 'hours', label: 'Horas de motor', type: 'number', step: '0.1', hint: '180' },
    ],
    columns: [
      { label: 'Mes', value: (r) => month(r.month) },
      { label: 'Km inicio', value: (r) => amount(r.startKm), num: true },
      { label: 'Km fin', value: (r) => amount(r.endKm), num: true },
      {
        label: 'Recorrido',
        value: (r) => (r.startKm !== null && r.endKm !== null ? amount(r.endKm - r.startKm) : '—'),
        num: true,
      },
      { label: 'Galones', value: (r) => amount(r.gallons, 1), num: true },
      {
        label: 'Km / galón',
        value: (r) =>
          r.startKm !== null && r.endKm !== null && r.gallons
            ? amount((r.endKm - r.startKm) / r.gallons, 1)
            : '—',
        num: true,
      },
      { label: 'Días', value: (r) => amount(r.days), num: true },
    ],
    sort: (a, b) => b.month.localeCompare(a.month),
    load: () => firstValueFrom(this.operationApi.getAll({ truckId: this.truckId })),
    toForm: (r) => ({
      month: r ? r.month.slice(0, 7) : todayIso().slice(0, 7),
      startKm: String(r?.startKm ?? ''),
      endKm: String(r?.endKm ?? ''),
      gallons: String(r?.gallons ?? ''),
      days: String(r?.days ?? ''),
      hours: String(r?.hours ?? ''),
    }),
    save: (id, v) => {
      const start = num(v['startKm']);
      const end = num(v['endKm']);
      if (start !== null && end !== null && end < start)
        throw new Error('El km de fin no puede ser menor que el de inicio.');
      return this.persist(this.operationApi, id, {
        truckId: this.truckId,
        month: v['month'] + '-01',
        startKm: start,
        endKm: end,
        gallons: num(v['gallons']),
        days: num(v['days']),
        hours: num(v['hours']),
      });
    },
    remove: (id) => firstValueFrom(this.operationApi.delete(id)),
  };

  protected readonly incidents: SectionConfig = {
    title: 'Novedades',
    subtitle: 'Comparendos, incidentes, fallas en vía y pendientes de la volqueta.',
    emptyText: 'Sin novedades.',
    fields: () => [
      { key: 'date', label: 'Fecha *', type: 'date', required: true },
      { key: 'reportedBy', label: 'Registrada por', hint: 'Carlos Ramírez' },
      { key: 'text', label: 'Novedad *', type: 'textarea', required: true, wide: true, hint: 'Comparendo por exceso de velocidad en la vía' },
    ],
    columns: [
      { label: 'Fecha', value: (r) => date(r.date) },
      { label: 'Novedad', value: (r) => r.text },
      { label: 'Registrada por', value: (r) => r.reportedBy ?? '—' },
    ],
    sort: (a, b) => b.date.localeCompare(a.date) || b.id - a.id,
    load: () => firstValueFrom(this.incidentApi.getAll({ truckId: this.truckId })),
    toForm: (r) => ({
      date: r?.date ?? todayIso(),
      reportedBy: r?.reportedBy ?? '',
      text: r?.text ?? '',
    }),
    save: (id, v) =>
      this.persist(this.incidentApi, id, {
        truckId: this.truckId,
        date: v['date'],
        text: v['text'].trim(),
        reportedBy: text(v['reportedBy']),
      }),
    remove: (id) => firstValueFrom(this.incidentApi.delete(id)),
  };

  ngOnInit(): void {
    void this.loadTruck();
  }

  private async loadTruck(): Promise<void> {
    try {
      this.truck.set(await firstValueFrom(this.truckApi.getById(this.truckId)));
    } catch (err) {
      this.error.set(errorMessage(err));
    }
  }

  protected back(): void {
    void this.router.navigate(['/volquetas']);
  }

  protected vehicle(truck: Truck): string {
    return (
      [truck.brand, truck.line, truck.model].filter((x) => x).join(' ') || 'Sin datos del vehículo'
    );
  }
}
