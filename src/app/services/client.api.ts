import { Injectable } from '@angular/core';
import { Client, ClientInput } from '../entities/client/client';
import { CrudApi } from './crud.api';

@Injectable({ providedIn: 'root' })
export class ClientApi extends CrudApi<Client, ClientInput> {
  protected readonly resource = 'Client';
}
