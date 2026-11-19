import { Component, computed, input } from '@angular/core';

@Component({
  selector: 'app-skeleton',
  templateUrl: './skeleton.html',
  styleUrl: './skeleton.css',
})
export class Skeleton {
  readonly rows = input(4);
  protected readonly lines = computed(() => Array.from({ length: this.rows() }, (_, i) => i));
}
