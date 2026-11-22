import { Injectable } from '@angular/core';
import { Material, MaterialInput } from '../entities/material/material';
import { CrudApi } from './crud.api';

@Injectable({ providedIn: 'root' })
export class MaterialApi extends CrudApi<Material, MaterialInput> {
  protected readonly resource = 'Material';
}
