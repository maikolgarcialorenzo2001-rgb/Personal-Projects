import {
  AngularNodeAppEngine,
  createNodeRequestHandler,
  isMainModule,
  writeResponseToNodeResponse,
} from '@angular/ssr/node';
import express from 'express';
import { join } from 'node:path';
import helmet from 'helmet';
import * as Sentry from '@sentry/node';

const browserDistFolder = join(import.meta.dirname, '../browser');

const app = express();
const angularApp = new AngularNodeAppEngine({
  allowedHosts: ['localhost', '127.0.0.1', '*'],
});

// ---------------------------------------------------------------------------
// Sentry (server-side)
// ---------------------------------------------------------------------------
Sentry.init({
  dsn: process.env['SENTRY_DSN'] || 'https://examplePublicKey@o0.ingest.sentry.io/0',
  environment: process.env['NODE_ENV'] || 'development',
  tracesSampleRate: process.env['NODE_ENV'] === 'production' ? 0.1 : 1.0,
  integrations: [Sentry.expressIntegration()],
});

// ---------------------------------------------------------------------------
// Security headers (helmet + CSP — Report-Only initially)
// ---------------------------------------------------------------------------
const isDev = process.env['NODE_ENV'] !== 'production';

app.use(
  helmet({
    contentSecurityPolicy: {
      useDefaults: true,
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: [
          "'self'",
          "'unsafe-inline'",
          'https://browser.sentry-cdn.com',
          ...(isDev ? ["'unsafe-eval'", 'blob:'] : []),
        ],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", 'data:', 'https://image.tmdb.org', 'https://*.supabase.co'],
        connectSrc: [
          "'self'",
          'https://*.supabase.co',
          'https://*.sentry.io',
          'https://api.themoviedb.org',
        ],
        frameSrc: ["'self'", 'https://www.youtube.com', 'https://www.youtube-nocookie.com'],
        fontSrc: ["'self'", 'data:'],
        objectSrc: ["'none'"],
        mediaSrc: ["'self'", 'https://*.tmdb.org'],
      },
    },
    crossOriginEmbedderPolicy: false, // needed for Angular SSR
  }),
);

// Serve static files from /browser
app.use(
  express.static(browserDistFolder, {
    maxAge: '1y',
    index: false,
    redirect: false,
  }),
);

// ---------------------------------------------------------------------------
// TMDB API proxy — strips API key from client, caches responses
// ---------------------------------------------------------------------------
interface CacheEntry {
  data: unknown;
  expiresAt: number;
}

const tmdbCache = new Map<string, CacheEntry>();

// 5 minutes for list endpoints, 30 minutes for detail endpoints
const LIST_TTL = 5 * 60 * 1000;
const DETAIL_TTL = 30 * 60 * 1000;

function isDetailEndpoint(path: string): boolean {
  // /movie/123, /tv/456, /movie/123/credits, etc. — numeric ID in path
  return /\/(movie|tv)\/\d+/.test(path);
}

function getFromCache(key: string): unknown | undefined {
  const entry = tmdbCache.get(key);
  if (entry && entry.expiresAt > Date.now()) {
    return entry.data;
  }
  if (entry) {
    tmdbCache.delete(key);
  }
  return undefined;
}

function setInCache(key: string, data: unknown, path: string): void {
  const ttl = isDetailEndpoint(path) ? DETAIL_TTL : LIST_TTL;
  tmdbCache.set(key, { data, expiresAt: Date.now() + ttl });
}

app.use('/api/tmdb', (req, res, _next) => {
  const apiKey = process.env['TMDB_API_KEY'];
  if (!apiKey) {
    res.status(500).json({ error: 'TMDB_API_KEY not configured on server' });
    return;
  }

  const cacheKey = req.url;
  const cached = getFromCache(cacheKey);
  if (cached !== undefined) {
    res.json(cached);
    return;
  }

  // Build target URL: strip /api/tmdb prefix, forward to TMDB API
  const tmdbPath = req.url.replace(/^\/api\/tmdb/, '');
  const targetUrl = new URL(`https://api.themoviedb.org/3${tmdbPath}`);

  // Forward original query params
  const params = new URLSearchParams(targetUrl.search);
  // Ensure api_key is server-side only — remove any client-supplied key
  params.delete('api_key');
  params.set('api_key', apiKey);
  targetUrl.search = params.toString();

  fetch(targetUrl.toString(), {
    headers: { Accept: 'application/json' },
  })
    .then(async (upstream) => {
      if (!upstream.ok) {
        const errorText = await upstream.text().catch(() => '');
        res.status(upstream.status).json({
          error: `TMDB upstream error ${upstream.status}`,
          details: errorText.slice(0, 200),
        });
        return;
      }
      const data = await upstream.json();
      setInCache(cacheKey, data, tmdbPath);
      res.json(data);
    })
    .catch((err) => {
      console.error('[TMDB Proxy] upstream fetch failed:', err);
      res.status(502).json({ error: 'TMDB API unreachable', detail: String(err) });
    });
});

// ---------------------------------------------------------------------------
// Angular SSR handler — all other requests
// ---------------------------------------------------------------------------
app.use((req, res, next) => {
  angularApp
    .handle(req)
    .then((response) =>
      response ? writeResponseToNodeResponse(response, res) : next(),
    )
    .catch(next);
});

// Sentry error handler must be after all other middleware
Sentry.setupExpressErrorHandler(app);

if (isMainModule(import.meta.url) || process.env['pm_id']) {
  const port = process.env['PORT'] || 4000;
  app.listen(port, (error) => {
    if (error) {
      throw error;
    }

    console.log(`Node Express server listening on http://localhost:${port}`);
  });
}

/**
 * Request handler used by the Angular CLI (for dev-server and during build) or Firebase Cloud Functions.
 */
export const reqHandler = createNodeRequestHandler(app);
