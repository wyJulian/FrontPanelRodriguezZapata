import { Injectable } from '@angular/core';
import {
  Worksite,
  WorksiteInput,
  WorksitePrice,
  WorksitePriceInput,
} from '../entities/worksite/worksite';
import { CrudApi } from './crud.api';

@Injectable({ providedIn: 'root' })
export class WorksiteApi extends CrudApi<Worksite, WorksiteInput> {
  protected readonly resource = 'Worksite';
}

@Injectable({ providedIn: 'root' })
export class WorksitePriceApi extends CrudApi<WorksitePrice, WorksitePriceInput> {
  protected readonly resource = 'WorksitePrice';
}
