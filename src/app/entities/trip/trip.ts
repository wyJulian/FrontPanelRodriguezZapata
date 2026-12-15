export type TripType = 'material' | 'dump';

export const TRIP_TYPE_LABELS: Record<TripType, string> = {
  material: 'Material',
  dump: 'Botadero',
};

export type TripUnit = 'm3' | 'ton';

export const TRIP_UNIT_LABELS: Record<TripUnit, string> = {
  m3: 'Metros cúbicos (m³)',
  ton: 'Toneladas',
};

export const MATERIALS = [
  'Arenilla',
  'Arena',
  'Base granular',
  'Base',
  'Subbase',
  'Grava',
  'Triturado',
  'Recebo',
  'Tierra',
  'Escombro',
];

export interface Trip {
  id: number;
  date: string;
  truckId: number;
  clientId: number;
  worksiteId: number | null;
  billingStatementId: number | null;
  invoiceId: number | null;
  billingStatementNumber?: number | null;
  invoiceNumber?: string | null;
  type: TripType;
  receiptNumber: string | null;
  dispatchNote: string | null;
  material: string;
  unit: TripUnit;
  quantity: number;
  km: number | null;
  volumeM3: number;
  pricePerM3: number;
  tripValue: number | null;
  isManualPrice: boolean;
  total: number;
  createdDate: string;
  modifiedDate: string | null;
}

export interface TripInput {
  date: string;
  truckId: number;
  clientId: number;
  worksiteId: number | null;
  billingStatementId: number | null;
  invoiceId: number | null;
  type: TripType;
  receiptNumber: string | null;
  dispatchNote: string | null;
  material: string;
  unit: TripUnit;
  quantity: number;
  km: number | null;
  pricePerM3: number;
  tripValue: number | null;
}
