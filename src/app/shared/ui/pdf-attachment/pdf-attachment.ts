import { Component, inject, input, output } from '@angular/core';
import { ToastService } from '../../../core/notification/toast.service';
import { ConfirmButton } from '../confirm-button/confirm-button';

const MAX_BYTES = 10 * 1024 * 1024;

@Component({
  selector: 'app-pdf-attachment',
  imports: [ConfirmButton],
  templateUrl: './pdf-attachment.html',
  styleUrl: './pdf-attachment.css',
})
export class PdfAttachment {
  private readonly toast = inject(ToastService);

  readonly hasPdf = input.required<boolean>();
  readonly name = input<string | null>(null);
  readonly subject = input.required<string>();
  readonly busy = input(false);

  readonly picked = output<File>();
  readonly view = output<void>();
  readonly remove = output<void>();

  protected pick(event: Event): void {
    const field = event.target as HTMLInputElement;
    const file = field.files?.[0];
    field.value = '';
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.pdf')) return this.toast.error('Elige un archivo PDF.');
    if (file.size === 0 || file.size > MAX_BYTES)
      return this.toast.error('El PDF debe pesar entre 1 byte y 10 MB.');
    this.picked.emit(file);
  }
}
