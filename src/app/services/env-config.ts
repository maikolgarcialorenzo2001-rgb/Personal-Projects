import { InjectionToken } from '@angular/core';

/** Runtime-resolved environment config — populated at bootstrap time */
export interface RuntimeEnvConfig {
  supabaseUrl: string;
  supabaseAnonKey: string;
}

/** Injection token for runtime env config */
export const RUNTIME_ENV_CONFIG = new InjectionToken<RuntimeEnvConfig>('RUNTIME_ENV_CONFIG', {
  providedIn: 'root',
  factory: () => {
    // Try to read from window.__ENV (set by server or deployment script)
    // Falls back to empty strings if not available
    const globalEnv = (globalThis as Record<string, unknown>)['__ENV'] as
      | Partial<RuntimeEnvConfig>
      | undefined;

    return {
      supabaseUrl: globalEnv?.supabaseUrl ?? '',
      supabaseAnonKey: globalEnv?.supabaseAnonKey ?? '',
    };
  },
});
