import { CurrencyPipe } from '@angular/common';
import { Component, computed, input } from '@angular/core';

export interface BarGroup {
  label: string;
  values: number[];
}

export interface BarSeries {
  name: string;
  tone: 'income' | 'expense';
}

@Component({
  selector: 'app-bar-chart',
  imports: [CurrencyPipe],
  templateUrl: './bar-chart.html',
  styleUrl: './bar-chart.css',
})
export class BarChart {
  readonly groups = input.required<BarGroup[]>();
  readonly series = input.required<BarSeries[]>();

  protected readonly max = computed(() => Math.max(1, ...this.groups().flatMap((g) => g.values)));

  protected height(value: number): number {
    return Math.max(value > 0 ? 2 : 0, Math.round((Math.max(0, value) / this.max()) * 100));
  }
}
