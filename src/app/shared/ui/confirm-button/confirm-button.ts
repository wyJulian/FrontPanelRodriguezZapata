import { Component, inject, input, output } from '@angular/core';
import { DialogService } from '../../../core/dialog/dialog.service';

@Component({
  selector: 'app-confirm-button',
  templateUrl: './confirm-button.html',
  styleUrl: './confirm-button.css',
})
export class ConfirmButton {
  private readonly dialogs = inject(DialogService);

  readonly label = input.required<string>();
  readonly message = input('El registro se eliminará y no se puede deshacer.');
  readonly danger = input(true);
  readonly disabled = input(false);
  readonly confirmed = output<void>();

  protected async click(): Promise<void> {
    if (await this.dialogs.confirm(this.message(), this.label(), this.danger())) this.confirmed.emit();
  }
}
