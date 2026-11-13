export type TireCondition = 'G' | 'F' | 'P';

export const TIRE_CONDITION_LABELS: Record<TireCondition, string> = {
  G: 'Bueno',
  F: 'Regular',
  P: 'Malo',
};

export const MIN_TREAD_DEPTH_MM = 1.6;

export const TIRE_POSITIONS_4X2 = [
  'Del. izquierda',
  'Del. derecha',
  'Tras. izq. ext.',
  'Tras. izq. int.',
  'Tras. der. int.',
  'Tras. der. ext.',
  'Repuesto',
];

export const TIRE_POSITIONS_6X4 = [
  'Del. izquierda',
  'Del. derecha',
  '1.er eje tras. izq. ext.',
  '1.er eje tras. izq. int.',
  '1.er eje tras. der. int.',
  '1.er eje tras. der. ext.',
  '2.º eje tras. izq. ext.',
  '2.º eje tras. izq. int.',
  '2.º eje tras. der. int.',
  '2.º eje tras. der. ext.',
  'Repuesto',
];

export const SCHEDULED_ACTIVITIES = [
  'Cambio aceite motor y filtro',
  'Engrase general (chasis y volco)',
  'Revisión frenos y ajuste',
  'Aceite caja / diferenciales',
  'Aceite y filtro hidráulico (volco)',
  'Rotación / alineación llantas',
];

export const DOCUMENT_NAMES = [
  'SOAT',
  'Técnico-mecánica',
  'Póliza RC extracontractual',
  'Póliza todo riesgo',
  'Extintor',
  'Tarjeta de operación',
  'Licencia de tránsito',
];

interface Audit {
  id: number;
  createdDate: string;
  modifiedDate: string | null;
}

export interface DocumentExpiration extends Audit {
  truckId: number;
  document: string;
  expirationDate: string;
}

export interface DocumentExpirationInput {
  truckId: number;
  document: string;
  expirationDate: string;
}

export interface ScheduledMaintenance extends Audit {
  truckId: number;
  activity: string;
  intervalKm: number | null;
  lastKm: number | null;
  nextKm: number | null;
  date: string | null;
  notes: string | null;
}

export interface ScheduledMaintenanceInput {
  truckId: number;
  activity: string;
  intervalKm: number | null;
  lastKm: number | null;
  nextKm: number | null;
  date: string | null;
  notes: string | null;
}

export interface Tire extends Audit {
  truckId: number;
  position: string;
  brand: string | null;
  treadDepthMm: number | null;
  pressurePsi: number | null;
  condition: TireCondition | null;
  notes: string | null;
}

export interface TireInput {
  truckId: number;
  position: string;
  brand: string | null;
  treadDepthMm: number | null;
  pressurePsi: number | null;
  condition: TireCondition | null;
  notes: string | null;
}

export interface MonthlyOperation extends Audit {
  truckId: number;
  month: string;
  startKm: number | null;
  endKm: number | null;
  gallons: number | null;
  days: number | null;
  hours: number | null;
}

export interface MonthlyOperationInput {
  truckId: number;
  month: string;
  startKm: number | null;
  endKm: number | null;
  gallons: number | null;
  days: number | null;
  hours: number | null;
}

export interface Incident extends Audit {
  truckId: number;
  date: string;
  text: string;
  reportedBy: string | null;
}

export interface IncidentInput {
  truckId: number;
  date: string;
  text: string;
  reportedBy: string | null;
}

export type MaintenanceType = 'P' | 'C';

export const MAINTENANCE_TYPE_LABELS: Record<MaintenanceType, string> = {
  P: 'Preventivo',
  C: 'Correctivo',
};

export interface Maintenance extends Audit {
  truckId: number;
  date: string;
  km: number | null;
  type: MaintenanceType;
  system: string | null;
  description: string;
  parts: string | null;
  workshop: string | null;
  amount: number;
  scheduledActivity: string | null;
  expenseId: number | null;
}

export interface MaintenanceInput {
  truckId: number;
  date: string;
  km: number | null;
  type: MaintenanceType;
  system: string | null;
  description: string;
  parts: string | null;
  workshop: string | null;
  amount: number;
  scheduledActivity: string | null;
  registerExpense: boolean;
}
