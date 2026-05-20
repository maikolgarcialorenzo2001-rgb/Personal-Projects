import { TestBed } from '@angular/core/testing';

import { LoginService } from './login-service';
import { RUNTIME_ENV_CONFIG } from './env-config';

describe('LoginService', () => {
  let service: LoginService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        {
          provide: RUNTIME_ENV_CONFIG,
          useValue: {
            supabaseUrl: 'https://test.supabase.co',
            supabaseAnonKey: 'test-anon-key',
          },
        },
      ],
    });
    service = TestBed.inject(LoginService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
