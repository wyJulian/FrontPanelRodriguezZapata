import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { AccountPayable, AccountPayableInput } from '../entities/account-payable/account-payable';
import { CrudApi } from './crud.api';

@Injectable({ providedIn: 'root' })
export class AccountPayableApi extends CrudApi<AccountPayable, AccountPayableInput> {
  protected readonly resource = 'AccountPayable';

  pay(id: number, paidDate: string, amount: number | null = null): Observable<AccountPayable> {
    return this.http.post<AccountPayable>(this.url + '/' + id + '/pay', { paidDate, amount });
  }
}
