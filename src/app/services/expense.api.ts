import { Injectable } from '@angular/core';
import { Expense, ExpenseInput } from '../entities/expense/expense';
import { CrudApi } from './crud.api';

@Injectable({ providedIn: 'root' })
export class ExpenseApi extends CrudApi<Expense, ExpenseInput> {
  protected readonly resource = 'Expense';
}
