// Run with: node --test worker/
import assert from 'node:assert/strict';
import { test } from 'node:test';
import worker from './index.js';

const env = { ASSETS: { fetch: async () => new Response('page') } };

test('passes API calls to the backend without the visitor\'s cookies or origin', async (t) => {
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => { calls.push({ url, options }); return Response.json({ ok: 1 }, { status: 201 }); });
  const reply = await worker.fetch(new Request('https://app.test/api/enquiries?a=1', {
    method: 'POST', body: '{"phone":"1"}', headers: { authorization: 'Bearer t', cookie: 'secret=1', origin: 'https://app.test', 'content-type': 'application/json' },
  }), env);
  assert.equal(reply.status, 201);
  assert.equal(calls[0].url, 'https://realestate-backend-1-ojiu.onrender.com/api/enquiries?a=1');
  assert.equal(calls[0].options.headers.get('authorization'), 'Bearer t');
  assert.equal(calls[0].options.headers.get('cookie'), null);
  assert.equal(calls[0].options.headers.get('origin'), null);
  assert.equal(new TextDecoder().decode(calls[0].options.body), '{"phone":"1"}');
});

test('serves the app for every other address', async () => {
  assert.equal(await (await worker.fetch(new Request('https://app.test/tabs/home'), env)).text(), 'page');
});
