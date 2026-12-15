export const EXPENSE_CATEGORIES = ['Combustible', 'Llantas', 'Mantenimiento', 'Peajes', 'Sueldos', 'Seguros', 'Técnico-mecánica', 'Otro'];

export interface Expense {
  id: number;
  date: string;
  truckId: number | null;
  category: string;
  description: string | null;
  supplier: string | null;
  receiptNumber: string | null;
  paymentMethod: string | null;
  subtotal: number | null;
  tax: number | null;
  withholding: number | null;
  creditNote: number | null;
  amount: number;
  worksiteId: number | null;
  createdDate: string;
  modifiedDate: string | null;
}

export interface ExpenseInput {
  date: string;
  truckId: number | null;
  category: string;
  description: string | null;
  supplier: string | null;
  receiptNumber: string | null;
  paymentMethod: string | null;
  subtotal: number | null;
  tax: number | null;
  withholding: number | null;
  creditNote: number | null;
  amount: number;
  worksiteId: number | null;
}
