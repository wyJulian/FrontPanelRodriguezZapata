import { Injectable } from '@angular/core';
import { Truck, TruckInput } from '../entities/truck/truck';
import { CrudApi } from './crud.api';

@Injectable({ providedIn: 'root' })
export class TruckApi extends CrudApi<Truck, TruckInput> {
  protected readonly resource = 'Truck';
}
