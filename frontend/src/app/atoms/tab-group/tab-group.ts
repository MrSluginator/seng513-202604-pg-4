import { Component, computed, input, model } from '@angular/core';
import { FormValueControl } from '@angular/forms/signals';

export interface TabOption<T = unknown> {
  value: T;
  label: string;
  disabled?: boolean;
}

let nextId = 0;

@Component({
  selector: 'f-tab-group',
  styleUrl: './tab-group.css',
  templateUrl: './tab-group.html',
})
export class TabGroup<T = unknown> implements FormValueControl<T | null> {
  readonly options = input.required<TabOption<T>[]>();

  readonly value = model<T | null>(null);

  readonly disabled = input<boolean>(false);
  readonly name = input<string>('');
  readonly touched = model<boolean>(false);

  private readonly generatedName = `f-tab-group-${nextId++}`;

  protected readonly groupName = computed(
    () => this.name() || this.generatedName
  );

  protected select(option: TabOption<T>): void {
    if (this.disabled() || option.disabled) return;
    this.value.set(option.value);
    this.touched.set(true);
  }

  protected onTouched(): void {
    this.touched.set(true);
  }
}
