export type WorksiteStatus = 'active' | 'finished';

export const WORKSITE_STATUS_LABELS: Record<WorksiteStatus, string> = {
  active: 'Activa',
  finished: 'Terminada',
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
}

export interface WorksitePrice {
  id: number;
  worksiteId: number;
  material: string;
  pricePerM3: number;
  createdDate: string;
  modifiedDate: string | null;
}

export interface WorksitePriceInput {
  worksiteId: number;
  material: string;
  pricePerM3: number;
}
