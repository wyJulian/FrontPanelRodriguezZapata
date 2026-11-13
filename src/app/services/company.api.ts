import { Injectable } from '@angular/core';
import { Company, CompanyInput } from '../entities/company/company';
import { CrudApi } from './crud.api';

@Injectable({ providedIn: 'root' })
export class CompanyApi extends CrudApi<Company, CompanyInput> {
  protected readonly resource = 'Company';
}
