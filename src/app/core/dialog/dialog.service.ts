import { Injectable, signal } from '@angular/core';

export interface DialogRequest {
  kind: 'confirm' | 'notice';
  title: string;
  message: string;
  confirmLabel: string;
  danger: boolean;
}

export interface OpenDialog extends DialogRequest {
  resolve: (accepted: boolean) => void;
}

@Injectable({ providedIn: 'root' })
export class DialogService {
  readonly current = signal<OpenDialog | null>(null);

  confirm(
    message: string,
    confirmLabel = 'Confirmar',
    danger = true,
    title = '¿Estás seguro?',
  ): Promise<boolean> {
    return this.open({ kind: 'confirm', title, message, confirmLabel, danger });
  }

  discardChanges(): Promise<boolean> {
    return this.confirm(
      'Tienes cambios sin guardar. Si continúas se perderán.',
      'Descartar cambios',
      true,
      '¿Descartar los cambios?',
    );
  }

  notice(message: string, title = 'Aviso'): Promise<boolean> {
    return this.open({ kind: 'notice', title, message, confirmLabel: 'Entendido', danger: false });
  }

  close(accepted: boolean): void {
    const dialog = this.current();
    this.current.set(null);
    dialog?.resolve(accepted);
  }

  private open(request: DialogRequest): Promise<boolean> {
    this.current()?.resolve(false);
    return new Promise((resolve) => this.current.set({ ...request, resolve }));
  }
}
