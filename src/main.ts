import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';
import * as Sentry from '@sentry/angular';

Sentry.init({
  dsn: (globalThis as Record<string, unknown>)['__SENTRY_DSN'] as string | undefined
    || 'https://examplePublicKey@o0.ingest.sentry.io/0',
  environment: (globalThis as Record<string, unknown>)['__SENTRY_ENV'] as string || 'development',
  tracesSampleRate: 1.0,
  integrations: [
    Sentry.browserTracingIntegration(),
    Sentry.replayIntegration({
      maskAllText: false,
      blockAllMedia: false,
    }),
  ],
  replaysSessionSampleRate: 0.1,
  replaysOnErrorSampleRate: 1.0,
});

bootstrapApplication(App, appConfig)
  .catch((err) => Sentry.captureException(err));
