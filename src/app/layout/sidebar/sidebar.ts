import { Component, input, output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { Icon } from '../../shared/ui/icon/icon';
import { MenuItem } from '../menu';

@Component({
  selector: 'app-sidebar',
  imports: [RouterLink, RouterLinkActive, Icon],
  templateUrl: './sidebar.html',
  styleUrl: './sidebar.css',
})
export class Sidebar {
  readonly items = input.required<MenuItem[]>();
  readonly userName = input('');
  readonly userRoles = input<string[]>([]);
  readonly brandTitle = input('Rodríguez Zapata');
  readonly brandSubtitle = input('Panel administrativo');
  readonly homeLink = input('/inicio');
  readonly showAlerts = input(false);
  readonly alertCount = input(0);
  readonly search = output<void>();
  readonly alerts = output<void>();
  readonly logout = output<void>();
}
