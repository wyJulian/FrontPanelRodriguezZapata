import { Component, computed, input, output } from '@angular/core';
import { ConfirmButton } from '../confirm-button/confirm-button';

export type ActionState = 'enabled' | 'disabled' | 'hidden';

@Component({
  selector: 'app-row-actions',
  imports: [ConfirmButton],
  templateUrl: './row-actions.html',
  styleUrl: './row-actions.css',
})
export class RowActions {
  readonly excel = input<ActionState>('hidden');
  readonly edit = input<ActionState>('hidden');
  readonly delete = input<ActionState>('hidden');
  readonly subject = input('');
  readonly reason = input('');
  readonly note = input('');
  readonly deleteLabel = input('Eliminar');
  readonly deleteMessage = input('El registro se eliminará y no se puede deshacer.');
  readonly excelClicked = output<void>();
  readonly editClicked = output<void>();
  readonly deleted = output<void>();

  protected readonly locked = computed(
    () => this.excel() === 'disabled' || this.edit() === 'disabled' || this.delete() === 'disabled',
  );
}
