import { Directive, input, output } from '@angular/core';

@Directive({
  selector: 'tr[appRowSelect]',
  host: {
    class: 'clickable',
    tabindex: '0',
    '[class.sel]': 'appRowSelect()',
    '[attr.aria-current]': 'appRowSelect() ? "true" : null',
    '(click)': 'pick($event)',
    '(keydown.enter)': 'pick($event)',
  },
})
export class RowSelect {
  readonly appRowSelect = input(false);
  readonly rowSelect = output<void>();

  protected pick(event: Event): void {
    const target = event.target as HTMLElement;
    if (
      target.closest(
        'button, a, input, select, textarea, label, app-confirm-button, app-row-actions',
      )
    )
      return;
    this.rowSelect.emit();
  }
}
