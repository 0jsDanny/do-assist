/**
 * Registers the offline cache (production builds only). `onUpdate` is called when a newer
 * version is ready, with the function that switches to it.
 */
export function registerServiceWorker(onUpdate: (apply: () => void) => void): void {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;

  const offer = (worker: ServiceWorker) =>
    onUpdate(() => {
      // Already switched (another tab, or a reload that was cancelled): just reload.
      if (worker.state === 'activated' || worker.state === 'activating') {
        window.location.reload();
        return;
      }
      navigator.serviceWorker.addEventListener('controllerchange', () => window.location.reload(), {
        once: true,
      });
      worker.postMessage('skip-waiting');
    });

  navigator.serviceWorker
    .register(`${import.meta.env.BASE_URL}sw.js`)
    .then((registration) => {
      // Without a controller this is the first visit: there is nothing to update from.
      if (registration.waiting && navigator.serviceWorker.controller) offer(registration.waiting);

      registration.addEventListener('updatefound', () => {
        const worker = registration.installing;
        worker?.addEventListener('statechange', () => {
          if (worker.state === 'installed' && navigator.serviceWorker.controller) offer(worker);
        });
      });
    })
    .catch(() => {
      // Private windows may refuse it; the app still works online.
    });
}
