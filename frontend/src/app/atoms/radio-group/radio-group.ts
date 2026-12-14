import { Component, computed, input, model } from '@angular/core';
import { FormValueControl } from '@angular/forms/signals';

export interface RadioOption<T = unknown> {
  value: T;
  label: string;
  disabled?: boolean;
}

let nextId = 0;

@Component({
  selector: 'f-radio-group',
  styleUrl: './radio-group.css',
  templateUrl: './radio-group.html',
})
export class RadioGroupComponent<
  T = unknown,
> implements FormValueControl<T | null> {
  readonly options = input.required<RadioOption<T>[]>();
  readonly id = input<string | undefined>(undefined);

  readonly value = model<T | null>(null);

  readonly disabled = input<boolean>(false);
  readonly name = input<string>('');
  readonly touched = model<boolean>(false);

  private readonly generatedName = `f-radio-group-${nextId++}`;

  protected readonly groupName = computed(
    () => this.name() || this.id() || this.generatedName
  );

  protected select(option: RadioOption<T>): void {
    if (this.disabled() || option.disabled) return;
    this.value.set(option.value);
    this.touched.set(true);
  }

  protected onTouched(): void {
    this.touched.set(true);
  }
}
