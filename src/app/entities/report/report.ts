export interface MonthSummary {
  month: string;
  income: number;
  expense: number;
}

export interface TruckSummary {
  truckId: number;
  licensePlate: string;
  income: number;
  expense: number;
  profit: number;
}

export interface ClientTotal {
  clientId: number;
  name: string;
  total: number;
}

export interface Dashboard {
  month: string;
  income: number;
  expense: number;
  profit: number;
  previousIncome: number;
  previousExpense: number;
  previousProfit: number;
  tripCount: number;
  receivableTotal: number;
  receivableInvoiceCount: number;
  overdueInvoiceCount: number;
  payableTotal: number;
  payableCount: number;
  lastMonths: MonthSummary[];
  trucks: TruckSummary[];
  year: number;
  topClients: ClientTotal[];
}

export interface ResultMonth {
  month: string;
  tripCount: number;
  income: number;
  expense: number;
  profit: number;
  previousProfit: number;
  collected: number;
}

export interface ResultTruck {
  truckId: number;
  licensePlate: string;
  isActive: boolean;
  tripCount: number;
  volume: number;
  income: number;
  expense: number;
  profit: number;
  km: number;
}

export interface ResultCategory {
  category: string;
  total: number;
  amounts: { truckId: number | null; amount: number }[];
}

export interface Results {
  year: number;
  period: string | null;
  months: ResultMonth[];
  totalIncome: number;
  totalExpense: number;
  totalCollected: number;
  totalTrips: number;
  trucks: ResultTruck[];
  generalExpense: number;
  categories: ResultCategory[];
}

export interface InvoiceAlert {
  invoiceId: number;
  number: string;
  clientId: number;
  clientName: string;
  balance: number;
  daysOverdue: number;
  dueDate: string;
}

export interface PayableAlert {
  accountPayableId: number;
  supplier: string;
  supplierInvoice: string | null;
  amount: number;
  daysToDue: number;
  dueDate: string;
}

export interface DocumentAlert {
  documentExpirationId: number;
  truckId: number;
  licensePlate: string;
  document: string;
  expirationDate: string;
  daysToExpire: number;
}

export interface MaintenanceAlert {
  truckId: number;
  licensePlate: string;
  kind: string;
  title: string;
  overdue: boolean;
  kmRemaining: number | null;
  daysRemaining: number | null;
}

export interface SearchItem {
  id: number;
  title: string;
  subtitle: string | null;
}

export interface SearchGroup {
  group: string;
  total: number;
  items: SearchItem[];
}

export interface SearchResult {
  groups: SearchGroup[];
}

export type CalendarEventType = 'document' | 'invoice' | 'payable';

export interface CalendarEvent {
  date: string;
  type: CalendarEventType;
  title: string;
  amount: number | null;
  paid: boolean;
}

export interface CalendarUpcoming {
  date: string;
  type: CalendarEventType;
  title: string;
  amount: number | null;
  daysLeft: number;
}

export interface Calendar {
  month: string;
  events: CalendarEvent[];
  upcoming: CalendarUpcoming[];
}

export interface Alerts {
  total: number;
  invoices: InvoiceAlert[];
  payables: PayableAlert[];
  documents: DocumentAlert[];
  maintenance: MaintenanceAlert[];
}
