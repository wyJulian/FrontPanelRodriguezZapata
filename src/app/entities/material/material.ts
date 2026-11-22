export interface Material {
  id: number;
  worksiteId: number;
  name: string;
  densityTonsPerM3: number | null;
  pricePerM3: number | null;
  createdDate: string;
  modifiedDate: string | null;
}

export interface MaterialInput {
  worksiteId: number;
  name: string;
  densityTonsPerM3: number;
  pricePerM3: number | null;
}
