import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it } from 'vitest';

const template = readFileSync(new URL('../../../scripts/sw.js', import.meta.url), 'utf8');

const SCOPE = 'https://example.test/do-assist/';
const IBGE = 'https://servicodados.ibge.gov.br/api/v1/localidades/estados/PA/municipios';

/** Just enough of the Cache Storage API, keyed by URL. */
const stores = new Map<string, Map<string, Response>>();
let network: (url: string) => Promise<Response>;

const open = async (name: string) => {
  const store = stores.get(name) ?? new Map<string, Response>();
  stores.set(name, store);
  return {
    addAll: async (requests: Request[]) => {
      for (const request of requests) store.set(request.url, await network(request.url));
    },
    put: async (request: Request, response: Response) => void store.set(request.url, response),
    match: async (request: Request, options?: { ignoreSearch?: boolean }) => {
      const url = options?.ignoreSearch ? request.url.split('?')[0] : request.url;
      return store.get(url)?.clone();
    },
  };
};
const caches = {
  open,
  keys: async () => [...stores.keys()],
  delete: async (name: string) => stores.delete(name),
};

/** Runs the worker as built for one version and returns a way to fire its events. */
function startWorker(version: string) {
  const listeners = new Map<string, (event: unknown) => void>();
  let skipped = false;
  const self = {
    location: new URL('sw.js', SCOPE),
    clients: { claim: async () => {} },
    skipWaiting: () => void (skipped = true),
    addEventListener: (type: string, listener: (event: unknown) => void) => listeners.set(type, listener),
  };
  const code = template
    .replace("'__VERSION__'", JSON.stringify(version))
    .replace('__FILES__', JSON.stringify(['./', 'data/cid10.json']));
  new Function('self', 'caches', 'fetch', code)(self, caches, (request: Request) => network(request.url));

  const lifecycle = async (type: 'install' | 'activate') => {
    let done: Promise<unknown> = Promise.resolve();
    listeners.get(type)!({ waitUntil: (promise: Promise<unknown>) => (done = promise) });
    await done;
  };

  return {
    install: () => lifecycle('install'),
    activate: () => lifecycle('activate'),
    message: (data: string) => listeners.get('message')!({ data }),
    skipped: () => skipped,
    /** Resolves to null when the worker leaves the request to the browser. */
    async get(url: string, mode = 'cors'): Promise<string | null> {
      let answer: Promise<Response> | null = null;
      listeners.get('fetch')!({
        request: { url, method: 'GET', mode },
        respondWith: (promise: Promise<Response>) => (answer = promise),
      });
      const response = await (answer as Promise<Response> | null);
      return response ? response.text() : null;
    },
  };
}

const online = async (url: string) => new Response(`net:${url}`);
const offline = async (): Promise<Response> => {
  throw new TypeError('offline');
};

beforeEach(() => {
  stores.clear();
  network = online;
});

describe('service worker', () => {
  it('abre a página e a tabela CID-10 sem internet', async () => {
    const worker = startWorker('v1');
    await worker.install();
    network = offline;

    expect(await worker.get(SCOPE, 'navigate')).toBe(`net:${SCOPE}`);
    expect(await worker.get(`${SCOPE}?origem=atalho`, 'navigate')).toBe(`net:${SCOPE}`);
    expect(await worker.get(`${SCOPE}data/cid10.json`)).toBe(`net:${SCOPE}data/cid10.json`);
  });

  it('guarda os municípios das UFs já consultadas e prefere a rede', async () => {
    const worker = startWorker('v1');
    network = async () => new Response('lista antiga');
    await worker.get(IBGE);
    network = async () => new Response('lista nova');
    expect(await worker.get(IBGE)).toBe('lista nova');

    network = async () => new Response('erro', { status: 503 });
    expect(await worker.get(IBGE)).toBe('lista nova');
    network = offline;
    expect(await worker.get(IBGE)).toBe('lista nova');
  });

  it('ao ativar, apaga só as próprias versões antigas', async () => {
    await open('outro-site-da-mesma-origem');
    await open('do-assist-ibge');
    await startWorker('v1').install();
    const next = startWorker('v2');
    await next.install();
    await next.activate();

    expect([...stores.keys()].sort()).toEqual([
      'do-assist-app-v2',
      'do-assist-ibge',
      'outro-site-da-mesma-origem',
    ]);
  });

  it('não troca de versão sem pedido e ignora outros endereços', async () => {
    const worker = startWorker('v1');
    await worker.install();
    expect(worker.skipped()).toBe(false);
    worker.message('skip-waiting');
    expect(worker.skipped()).toBe(true);
    expect(await worker.get('https://example.test/outro-site/')).toBeNull();
  });
});
