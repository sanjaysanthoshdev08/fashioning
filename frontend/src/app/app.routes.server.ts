import { RenderMode, ServerRoute } from '@angular/ssr';

// Public, static pages are prerendered at build time. Pages that depend on the logged-in user
// render in the browser only, because the server never sees the in-memory access token.
export const serverRoutes: ServerRoute[] = [
  { path: '', renderMode: RenderMode.Prerender },
  { path: 'privacy', renderMode: RenderMode.Prerender },
  { path: 'terms', renderMode: RenderMode.Prerender },
  { path: '**', renderMode: RenderMode.Client },
];
