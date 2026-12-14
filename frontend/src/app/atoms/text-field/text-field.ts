import { Component, computed, input, model } from '@angular/core';
import { FormValueControl, ValidationError } from '@angular/forms/signals';

let nextId = 0;

@Component({
  selector: 'f-text-field',
  styleUrl: './text-field.css',
  templateUrl: './text-field.html',
})
export class TextField implements FormValueControl<string | null> {
  label = input<string>();
  placeholder = input<string>();
  error = input<string | null>();
  showError = input<boolean>(true);
  id = input<string>(`f-text-field-${nextId++}`);

  readonly value = model<string | null>('');
  readonly touched = model(false);
  readonly disabled = input(false);
  readonly readonly = input(false);
  readonly errors = input<readonly ValidationError.WithOptionalFieldTree[]>([]);

  protected displayError = computed(
    () =>
      this.error() ??
      (this.touched() ? this.errors()[0]?.message : null) ??
      null
  );
  protected errorId = computed(() => `${this.id()}-error`);

  protected handleInput(event: Event): void {
    this.value.set((event.target as HTMLInputElement).value);
  }

  protected onTouched(): void {
    this.touched.set(true);
  }
}
