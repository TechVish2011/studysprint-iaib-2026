import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';

const serviceWorkerSource = await readFile(new URL('../public/sw.js', import.meta.url), 'utf8');

function createServiceWorker(fetchImpl, cachedPage = null) {
  const listeners = {};
  const cacheEntries = new Map();
  const cacheNames = new Set();
  const caches = {
    async open(name) {
      cacheNames.add(name);
      return {
        addAll: async () => {},
        put: async (key, value) => cacheEntries.set(typeof key === 'string' ? key : key.url, value),
      };
    },
    async match(key) {
      const cacheKey = typeof key === 'string' ? key : key.url;
      return cacheKey === '/index.html' && cachedPage
        ? cachedPage
        : cacheEntries.get(cacheKey);
    },
    async keys() {
      return [...cacheNames];
    },
    async delete(name) {
      return cacheNames.delete(name);
    },
  };
  const self = {
    location: { origin: 'https://studysprint.test' },
    clients: { claim: async () => {} },
    addEventListener: (type, callback) => {
      listeners[type] = callback;
    },
    skipWaiting: () => {},
  };
  vm.runInNewContext(serviceWorkerSource, { self, caches, fetch: fetchImpl, URL, Response, console });
  return { listeners, cacheEntries };
}

test('service worker fetches fresh HTML before using its offline cache', async () => {
  let fetchCount = 0;
  const { listeners, cacheEntries } = createServiceWorker(async () => {
    fetchCount += 1;
    return new Response('fresh page');
  });
  const waitUntilPromises = [];
  let responsePromise;

  listeners.fetch({
    request: {
      method: 'GET',
      mode: 'navigate',
      url: 'https://studysprint.test/',
    },
    respondWith: (promise) => {
      responsePromise = promise;
    },
    waitUntil: (promise) => waitUntilPromises.push(promise),
  });

  const response = await responsePromise;
  await Promise.all(waitUntilPromises);
  assert.equal(fetchCount, 1);
  assert.equal(await response.text(), 'fresh page');
  assert.equal(await cacheEntries.get('/index.html').text(), 'fresh page');
});

test('service worker serves the cached app shell when navigation is offline', async () => {
  const { listeners } = createServiceWorker(
    async () => {
      throw new Error('offline');
    },
    new Response('cached page')
  );
  let responsePromise;

  listeners.fetch({
    request: {
      method: 'GET',
      mode: 'navigate',
      url: 'https://studysprint.test/',
    },
    respondWith: (promise) => {
      responsePromise = promise;
    },
    waitUntil: () => {},
  });

  assert.equal(await (await responsePromise).text(), 'cached page');
});

test('service worker does not cache API responses', () => {
  let handled = false;
  const { listeners } = createServiceWorker(async () => new Response('api'));
  listeners.fetch({
    request: {
      method: 'GET',
      mode: 'cors',
      url: 'https://studysprint.test/api/ai-coach',
    },
    respondWith: () => {
      handled = true;
    },
    waitUntil: () => {},
  });
  assert.equal(handled, false);
});
