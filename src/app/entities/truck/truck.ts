export interface Truck {
  id: number;
  licensePlate: string;
  bedCapacityM3: number;
  isActive: boolean;
  brand: string | null;
  line: string | null;
  model: string | null;
  color: string | null;
  serviceType: string | null;
  fuelType: string | null;
  axles: string | null;
  payloadTons: number | null;
  engine: string | null;
  chassis: string | null;
  serialNumber: string | null;
  engineDisplacement: string | null;
  transitLicense: string | null;
  gps: string | null;
  owner: string | null;
  ownerIdNumber: string | null;
  affiliatedCompany: string | null;
  ownerPhone: string | null;
  currentKm: number | null;
  tiresCheckedDate: string | null;
  driverName: string | null;
  driverIdNumber: string | null;
  driverLicense: string | null;
  driverLicenseCategory: string | null;
  driverPhone: string | null;
  driverEmergencyContact: string | null;
  createdDate: string;
  modifiedDate: string | null;
}

export type TruckInput = Omit<Truck, 'id' | 'createdDate' | 'modifiedDate'>;
