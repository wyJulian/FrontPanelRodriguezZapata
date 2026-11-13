import { inject } from '@angular/core';
import { CanActivateChildFn, CanActivateFn, Router } from '@angular/router';
import { MENU } from '../../layout/menu';
import { AuthStore } from './auth.store';

export const authGuard: CanActivateFn = async () => {
  const auth = inject(AuthStore);
  const router = inject(Router);
  return (await auth.loadUser()) ? true : router.createUrlTree(['/login']);
};

export const pageGuard: CanActivateChildFn = (route) => {
  const auth = inject(AuthStore);
  const segment = (route.routeConfig?.path ?? '').split('/')[0];
  if (segment === '' || segment === '**' || auth.canAccess(segment)) return true;
  const fallback = MENU.find((item) => item.ready && auth.canAccess(item.path))?.path ?? 'ajustes';
  return inject(Router).createUrlTree(['/' + fallback]);
};
