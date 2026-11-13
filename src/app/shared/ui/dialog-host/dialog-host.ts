import { Component, effect, ElementRef, inject, viewChild } from '@angular/core';
import { DialogService } from '../../../core/dialog/dialog.service';

@Component({
  selector: 'app-dialog-host',
  templateUrl: './dialog-host.html',
  styleUrl: './dialog-host.css',
})
export class DialogHost {
  protected readonly dialogs = inject(DialogService);
  private readonly box = viewChild<ElementRef<HTMLDialogElement>>('box');

  constructor() {
    effect(() => {
      const element = this.box()?.nativeElement;
      const open = this.dialogs.current() !== null;
      if (!element) return;
      if (open && !element.open) element.showModal();
      if (!open && element.open) element.close();
    });
  }

  protected cancel(event: Event): void {
    event.preventDefault();
    this.dialogs.close(false);
  }

  protected backdrop(event: MouseEvent): void {
    if (event.target === event.currentTarget) this.dialogs.close(false);
  }
}
