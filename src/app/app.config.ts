// src/app/app.config.ts
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withInMemoryScrolling } from '@angular/router';
import { routes } from './app.routes';
import { provideClientHydration, withEventReplay } from '@angular/platform-browser';
import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { loadingInterceptor } from './interceptors/loading-interceptor';
import { RUNTIME_ENV_CONFIG } from './services/env-config';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes,
      withInMemoryScrolling({
        scrollPositionRestoration: 'enabled',
        anchorScrolling: 'disabled',
      }),
    ),
    provideClientHydration(withEventReplay()),
    provideHttpClient(withFetch(), withInterceptors([loadingInterceptor])),
    // Runtime env config — override at deployment via window.__ENV or provide here
    {
      provide: RUNTIME_ENV_CONFIG,
      useValue: {
        supabaseUrl: 'https://qgssgkixvvjjgfgqsbnd.supabase.co',
        supabaseAnonKey: 'sb_publishable_XP-eDcwZx4x8S7M7bjo_Ug_vyjEVKKM',
      },
    },
  ]
};
