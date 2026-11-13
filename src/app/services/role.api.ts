import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Role, RoleInput } from '../entities/role/role';
import { CrudApi } from './crud.api';

@Injectable({ providedIn: 'root' })
export class RoleApi extends CrudApi<Role, RoleInput> {
  protected readonly resource = 'Role';

  setPages(id: number, pageIds: number[]): Observable<Role> {
    return this.http.put<Role>(this.url + '/' + id + '/pages', { pageIds });
  }
}
