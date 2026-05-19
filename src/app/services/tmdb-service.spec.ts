import { TestBed } from '@angular/core/testing';

import { TmdvService } from './tmdv-service';

describe('TmdvService', () => {
  let service: TmdvService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(TmdvService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
