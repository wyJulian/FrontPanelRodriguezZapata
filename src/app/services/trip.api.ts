import { Injectable } from '@angular/core';
import { Trip, TripInput } from '../entities/trip/trip';
import { CrudApi } from './crud.api';

@Injectable({ providedIn: 'root' })
export class TripApi extends CrudApi<Trip, TripInput> {
  protected readonly resource = 'Trip';
}
