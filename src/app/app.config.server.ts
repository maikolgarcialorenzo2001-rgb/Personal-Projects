import { mergeApplicationConfig, ApplicationConfig } from '@angular/core';
import { provideServerRendering, withRoutes } from '@angular/ssr';
import { appConfig } from './app.config';
import { serverRoutes } from './app.routes.server';
import { RUNTIME_ENV_CONFIG } from './services/env-config';

const serverConfig: ApplicationConfig = {
  providers: [
    provideServerRendering(withRoutes(serverRoutes)),
    // Server-side runtime env — can be overridden via process.env at deploy time
    {
      provide: RUNTIME_ENV_CONFIG,
      useValue: {
        supabaseUrl: process.env['SUPABASE_URL'] || 'https://qgssgkixvvjjgfgqsbnd.supabase.co',
        supabaseAnonKey: process.env['SUPABASE_ANON_KEY'] || 'sb_publishable_XP-eDcwZx4x8S7M7bjo_Ug_vyjEVKKM',
      },
    },
  ]
};

export const config = mergeApplicationConfig(appConfig, serverConfig);
