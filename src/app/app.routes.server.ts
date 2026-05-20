import { RenderMode, ServerRoute } from '@angular/ssr';

export const serverRoutes: ServerRoute[] = [
  // Auth-protected routes — must use Server for dynamic content
  {
    path: 'home',
    renderMode: RenderMode.Server,
  },
  {
    path: 'movies',
    renderMode: RenderMode.Server,
  },
  {
    path: 'series',
    renderMode: RenderMode.Server,
  },
  {
    path: 'anime',
    renderMode: RenderMode.Server,
  },
  {
    path: 'cartoons',
    renderMode: RenderMode.Server,
  },
  {
    path: 'news',
    renderMode: RenderMode.Server,
  },
  {
    path: 'my-playlist',
    renderMode: RenderMode.Server,
  },
  {
    path: 'edit-profile',
    renderMode: RenderMode.Server,
  },
  {
    path: 'settings',
    renderMode: RenderMode.Server,
  },
  {
    path: 'open-trailer/:type/:id',
    renderMode: RenderMode.Server,
  },
  // Parameterized public route — needs Server (no getPrerenderParams)
  {
    path: 'create-account/:terms',
    renderMode: RenderMode.Server,
  },
  {
    path: '**',
    renderMode: RenderMode.Prerender,
  },
];
