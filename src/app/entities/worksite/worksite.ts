export type WorksiteStatus = 'active' | 'finished';

export const WORKSITE_STATUS_LABELS: Record<WorksiteStatus, string> = {
  active: 'Activa',
  finished: 'Terminada',
};

export type ChargeType = 'material' | 'km';

export const CHARGE_TYPE_LABELS: Record<ChargeType, string> = {
  material: 'Por material',
  km: 'Por tarifa y km',
};

export interface Worksite {
  id: number;
  clientId: number;
  name: string;
  location: string | null;
  contact: string | null;
  phone: string | null;
  email: string | null;
  status: WorksiteStatus;
  chargeType: ChargeType;
  kmTariff: number | null;
  createdDate: string;
  modifiedDate: string | null;
}

export interface WorksiteInput {
  clientId: number;
  name: string;
  location: string | null;
  contact: string | null;
  phone: string | null;
  email: string | null;
  status: WorksiteStatus;
  chargeType: ChargeType;
  kmTariff: number | null;
}
