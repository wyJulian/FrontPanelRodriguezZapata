import { Injectable } from '@angular/core';
import { Page, PageInput } from '../entities/page/page';
import { CrudApi } from './crud.api';

@Injectable({ providedIn: 'root' })
export class PageApi extends CrudApi<Page, PageInput> {
  protected readonly resource = 'Page';
}
