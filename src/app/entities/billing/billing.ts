import { TripType, TripUnit } from '../trip/trip';

export interface BillingStatement {
  id: number;
  number: number;
  clientId: number;
  date: string;
  invoiceId: number | null;
  createdDate: string;
  modifiedDate: string | null;
  hasPdf: boolean;
  pdfName: string | null;
}

export interface ComposeTripInput {
  date: string;
  truckId: number;
  worksiteId: number | null;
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

export interface ComposeInput {
  clientId: number;
  date: string;
  trips: ComposeTripInput[];
}

export interface RecomposeInput {
  date: string;
  trips: (ComposeTripInput & { id?: number })[];
}

export interface Invoice {
  id: number;
  number: string;
  clientId: number;
  issueDate: string;
  amount: number;
  status: 'pending' | 'paid';
  paidDate: string | null;
  createdDate: string;
  modifiedDate: string | null;
  hasPdf: boolean;
  pdfName: string | null;
}

export interface IssueInvoiceInput {
  number: string;
  clientId: number;
  issueDate: string;
  billingStatementIds: number[];
  tripIds: number[];
}

export interface InvoicePayment {
  id: number;
  invoiceId: number;
  date: string;
  amount: number;
  note: string | null;
  recordedBy: string | null;
  createdDate: string;
  modifiedDate: string | null;
}

export interface InvoicePaymentInput {
  invoiceId: number;
  date: string;
  amount: number;
  note: string | null;
}

export type PortfolioState = 'overdue' | 'pending' | 'paid';

export const PORTFOLIO_STATE_LABELS: Record<PortfolioState, string> = {
  overdue: 'Vencida',
  pending: 'Pendiente',
  paid: 'Pagada',
};

export interface PortfolioInvoice {
  id: number;
  number: string;
  clientId: number;
  clientName: string;
  issueDate: string;
  dueDate: string;
  amount: number;
  paidAmount: number;
  balance: number;
  state: PortfolioState;
  daysToDue: number;
  paymentCount: number;
  paidDate: string | null;
  hasPdf: boolean;
  pdfName: string | null;
}

export interface ClientStatement {
  clientId: number;
  clientName: string;
  unbilled: number;
  unbilledStatementCount: number;
  withoutStatement: number;
  billed: number;
  paid: number;
  total: number;
  balance: number;
  invoiceCount: number;
}

export interface ClientStatementWorksite {
  name: string;
  unbilled: number;
  withoutStatement: number;
  billed: number;
}

export interface ClientStatementRelation {
  id: number;
  number: number;
  date: string;
  worksites: string;
  tripCount: number;
  total: number;
}

export interface ClientStatementPayment {
  date: string;
  amount: number;
  note: string | null;
}

export interface ClientStatementInvoice {
  id: number;
  number: string;
  issueDate: string;
  dueDate: string;
  amount: number;
  paidAmount: number;
  balance: number;
  state: PortfolioState;
  payments: ClientStatementPayment[];
}

export interface ClientStatementDetail extends ClientStatement {
  taxId: string | null;
  worksites: ClientStatementWorksite[];
  statements: ClientStatementRelation[];
  invoices: ClientStatementInvoice[];
}

export interface Portfolio {
  receivable: number;
  overdue: number;
  pendingInvoiceCount: number;
  unbilledAmount: number;
  unbilledTripCount: number;
  unbilledWithoutStatementCount: number;
  collectedThisMonth: number;
  invoices: PortfolioInvoice[];
}
