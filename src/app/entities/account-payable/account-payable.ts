export type PayableStatus = 'pending' | 'paid';

export type PayableState = 'overdue' | 'dueSoon' | 'pending' | 'paid';

export const PAYABLE_STATE_LABELS: Record<PayableState, string> = {
  overdue: 'Vencida',
  dueSoon: 'Por vencer',
  pending: 'Pendiente',
  paid: 'Pagada',
};

export interface AccountPayable {
  id: number;
  date: string;
  truckId: number | null;
  category: string;
  description: string | null;
  supplier: string;
  supplierInvoice: string | null;
  amount: number;
  paidAmount: number;
  termDays: number | null;
  status: PayableStatus;
  paidDate: string | null;
  expenseId: number | null;
  worksiteId: number | null;
  createdDate: string;
  modifiedDate: string | null;
}

export interface AccountPayableInput {
  date: string;
  truckId: number | null;
  category: string;
  description: string | null;
  supplier: string;
  supplierInvoice: string | null;
  amount: number;
  termDays: number | null;
  status: PayableStatus;
  paidDate: string | null;
  expenseId: number | null;
  worksiteId: number | null;
}
