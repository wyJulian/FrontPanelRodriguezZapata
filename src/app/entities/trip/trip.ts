export type TripType = 'material' | 'dump';

export const TRIP_TYPE_LABELS: Record<TripType, string> = {
  material: 'Material',
  dump: 'Botadero',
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
  volumeM3: number;
  pricePerM3: number;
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
  volumeM3: number;
  pricePerM3: number;
  isManualPrice: boolean;
}
