import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root',
})
export class FormService {
  private formData: unknown = null;

  setFormData<T>(data: T) {
    this.formData = data;
  }

  getFormData<T>(): T | null {
    return this.formData as T | null;
  }

  clearFormData() {
    this.formData = null;
  }
}
