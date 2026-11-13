export interface Page {
  id: number;
  name: string;
  route: string;
  description: string | null;
  createdDate: string;
  modifiedDate: string | null;
}

export interface PageInput {
  name: string;
  route: string;
  description: string | null;
}
