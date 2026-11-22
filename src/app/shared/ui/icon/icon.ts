import { Component, input } from '@angular/core';

export type IconName =
  | 'inicio'
  | 'resultados'
  | 'viajes'
  | 'clientes'
  | 'obras'
  | 'materiales'
  | 'gastos'
  | 'cartera'
  | 'relaciones'
  | 'por-pagar'
  | 'calendario'
  | 'volquetas'
  | 'usuarios'
  | 'empresa'
  | 'roles'
  | 'paginas'
  | 'ajustes'
  | 'salir'
  | 'buscar'
  | 'campana';

@Component({
  selector: 'app-icon',
  templateUrl: './icon.html',
  styleUrl: './icon.css',
})
export class Icon {
  readonly name = input.required<IconName>();
}
