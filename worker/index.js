// Serves the browser version, and passes its /api calls on to the backend.
// The browser then talks to one address only, so the backend needs no CORS entry for it.
const BACKEND = 'https://realestate-backend-1-ojiu.onrender.com';
const PASS_ON = ['accept', 'authorization', 'content-type'];

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(request);

    const headers = new Headers();
    for (const name of PASS_ON) {
      const value = request.headers.get(name);
      if (value) headers.set(name, value);
    }
    // Lets the backend tell visitors apart, for example for rate limits.
    headers.set('x-forwarded-for', request.headers.get('cf-connecting-ip') ?? '');

    const hasBody = !['GET', 'HEAD'].includes(request.method);
    try {
      const reply = await fetch(BACKEND + url.pathname + url.search, {
        method: request.method,
        headers,
        body: hasBody ? await request.arrayBuffer() : undefined,
        redirect: 'manual',
      });
      return new Response(reply.body, {
        status: reply.status,
        headers: { 'content-type': reply.headers.get('content-type') ?? 'application/json', 'cache-control': 'no-store' },
      });
    } catch {
      return Response.json({ error: 'The server could not be reached.' }, { status: 502 });
    }
  },
};
