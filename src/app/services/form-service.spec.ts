import { describe, it, expect, beforeEach } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { FormService } from './form-service';

interface TestForm {
  name: string;
  email: string;
  age: number;
}

describe('FormService', () => {
  let service: FormService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(FormService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('setFormData / getFormData', () => {
    it('should store and retrieve form data', () => {
      const data: TestForm = { name: 'John', email: 'john@test.com', age: 30 };
      service.setFormData(data);
      expect(service.getFormData<TestForm>()).toEqual(data);
    });

    it('should return null when no data is set', () => {
      expect(service.getFormData()).toBeNull();
    });

    it('should overwrite previous data on subsequent set', () => {
      service.setFormData({ name: 'First', email: 'a@b.com', age: 1 });
      service.setFormData({ name: 'Second', email: 'c@d.com', age: 2 });
      expect(service.getFormData<TestForm>()?.name).toBe('Second');
    });

    it('should handle primitive types', () => {
      service.setFormData('test-string');
      expect(service.getFormData<string>()).toBe('test-string');

      service.setFormData(42);
      expect(service.getFormData<number>()).toBe(42);
    });

    it('should handle arrays', () => {
      const arr = [1, 2, 3];
      service.setFormData(arr);
      expect(service.getFormData<number[]>()).toEqual([1, 2, 3]);
    });

    it('should handle nested objects', () => {
      const nested = {
        user: {
          name: 'John',
          address: { city: 'NYC', zip: '10001' },
        },
      };
      service.setFormData(nested);
      expect((service.getFormData() as { user: { address: { city: string } } }).user.address.city).toBe('NYC');
    });
  });

  describe('clearFormData', () => {
    it('should clear stored data', () => {
      service.setFormData({ name: 'Test', email: 't@t.com', age: 25 });
      expect(service.getFormData()).not.toBeNull();

      service.clearFormData();
      expect(service.getFormData()).toBeNull();
    });

    it('should be safe to call when no data is set', () => {
      expect(() => service.clearFormData()).not.toThrow();
      expect(service.getFormData()).toBeNull();
    });
  });

  describe('type safety', () => {
    it('should allow generic type parameter on get', () => {
      interface Address { city: string; country: string }
      service.setFormData<Address>({ city: 'Buenos Aires', country: 'Argentina' });
      const result = service.getFormData<Address>();
      expect(result?.city).toBe('Buenos Aires');
      expect(result?.country).toBe('Argentina');
    });
  });
});
