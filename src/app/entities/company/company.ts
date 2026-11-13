export interface Company {
  id: number;
  name: string;
  taxId: string | null;
  address: string | null;
  city: string | null;
  phones: string | null;
  email: string | null;
  logo: string | null;
  createdDate: string;
  modifiedDate: string | null;
}

export interface CompanyInput {
  name: string;
  taxId: string | null;
  address: string | null;
  city: string | null;
  phones: string | null;
  email: string | null;
  logo: string | null;
}
