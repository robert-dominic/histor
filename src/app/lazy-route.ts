// src/app/lazy-route.ts
// A route's page, loaded the first time it is visited (React.lazy), so the landing ships only what it needs.
// Once a page's module is in, its factory hands it back synchronously, so React renders it without suspending:
// the tests preload every page (preloadRoutes) and render the router as before.
import { lazy, type ComponentType } from 'react';

type PageModule = { default: ComponentType };
const preloaders: Array<() => Promise<unknown>> = [];

export function lazyRoute(load: () => Promise<PageModule>): ComponentType {
  let loaded: PageModule | undefined;
  const preload = () => load().then(mod => (loaded = mod));
  preloaders.push(preload);
  return lazy(() =>
    loaded !== undefined
      ? ({ then: (resolve: (mod: PageModule) => void) => resolve(loaded as PageModule) } as unknown as Promise<PageModule>)
      : preload()
  );
}

/** Loads every lazy page now (the tests, so the router renders synchronously). */
export function preloadRoutes(): Promise<unknown> {
  return Promise.all(preloaders.map(preload => preload()));
}
