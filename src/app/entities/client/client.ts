export interface Client {
  id: number;
  name: string;
  taxId: string | null;
  phone: string | null;
  email: string | null;
  reportByMaterial: boolean;
  createdDate: string;
  modifiedDate: string | null;
}

export interface ClientInput {
  name: string;
  taxId?: string | null;
  phone?: string | null;
  email?: string | null;
  reportByMaterial: boolean;
}
