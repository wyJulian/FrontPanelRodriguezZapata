import { Component, computed, ElementRef, inject, input, model, signal } from '@angular/core';

export interface MultiSelectOption {
  id: number;
  label: string;
}

@Component({
  selector: 'app-multi-select',
  templateUrl: './multi-select.html',
  styleUrl: './multi-select.css',
  host: {
    '(document:click)': 'closeOnOutsideClick($event)',
    '(keydown.escape)': 'open.set(false)',
  },
})
export class MultiSelect {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly options = input.required<MultiSelectOption[]>();
  readonly selected = model<number[]>([]);
  readonly placeholder = input('Elegir…');

  protected readonly open = signal(false);

  protected readonly summary = computed(() => {
    const names = this.options()
      .filter((o) => this.selected().includes(o.id))
      .map((o) => o.label);
    if (names.length === 0) return this.placeholder();
    return names.length <= 2 ? names.join(', ') : `${names.length} seleccionados`;
  });

  protected toggle(id: number): void {
    this.selected.update((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));
  }

  protected closeOnOutsideClick(event: Event): void {
    if (!this.host.nativeElement.contains(event.target as Node)) this.open.set(false);
  }
}
