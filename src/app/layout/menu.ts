import { IconName } from '../shared/ui/icon/icon';

export interface MenuItem {
  path: string;
  label: string;
  icon: IconName;
  ready: boolean;
}

export const MENU: MenuItem[] = [
  { path: 'inicio', label: 'Inicio', icon: 'inicio', ready: true },
  { path: 'resultados', label: 'Resultados', icon: 'resultados', ready: true },
  { path: 'viajes', label: 'Viajes', icon: 'viajes', ready: true },
  { path: 'clientes', label: 'Clientes', icon: 'clientes', ready: true },
  { path: 'obras', label: 'Obras', icon: 'obras', ready: true },
  { path: 'materiales', label: 'Materiales', icon: 'materiales', ready: true },
  { path: 'gastos', label: 'Gastos', icon: 'gastos', ready: true },
  { path: 'cartera', label: 'Cartera', icon: 'cartera', ready: true },
  { path: 'relaciones', label: 'Relaciones', icon: 'relaciones', ready: true },
  { path: 'por-pagar', label: 'Por pagar', icon: 'por-pagar', ready: true },
  { path: 'calendario', label: 'Calendario', icon: 'calendario', ready: true },
  { path: 'volquetas', label: 'Volquetas', icon: 'volquetas', ready: true },
  { path: 'usuarios', label: 'Usuarios', icon: 'usuarios', ready: true },
  { path: 'empresa', label: 'Empresa', icon: 'empresa', ready: true },
  { path: 'roles', label: 'Roles y permisos', icon: 'roles', ready: true },
  { path: 'paginas', label: 'Páginas', icon: 'paginas', ready: true },
  { path: 'ajustes', label: 'Mi cuenta', icon: 'ajustes', ready: true },
];
