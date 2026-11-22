import { Injectable } from '@angular/core';
import { Worksite, WorksiteInput } from '../entities/worksite/worksite';
import { CrudApi } from './crud.api';

@Injectable({ providedIn: 'root' })
export class WorksiteApi extends CrudApi<Worksite, WorksiteInput> {
  protected readonly resource = 'Worksite';
}
