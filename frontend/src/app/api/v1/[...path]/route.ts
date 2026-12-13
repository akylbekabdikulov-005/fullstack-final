import type { NextRequest } from 'next/server';

// Runtime reverse proxy: browser -> /api/v1/* (same origin, no CORS) -> backend.
// INTERNAL_BACKEND_URL is read per request, so ONE built image works in every environment.
export const dynamic = 'force-dynamic';

const FORWARD_REQUEST_HEADERS = ['authorization', 'content-type', 'accept', 'x-forwarded-for', 'user-agent'];
const FORWARD_RESPONSE_HEADERS = ['content-type', 'cache-control', 'content-disposition'];

async function proxy(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }): Promise<Response> {
  const { path } = await ctx.params;
  const backend = process.env.INTERNAL_BACKEND_URL || 'http://localhost:8080';
  const target = `${backend}/api/v1/${path.map(encodeURIComponent).join('/')}${req.nextUrl.search}`;

  const headers = new Headers();
  for (const name of FORWARD_REQUEST_HEADERS) {
    const value = req.headers.get(name);
    if (value) headers.set(name, value);
  }

  try {
    const upstream = await fetch(target, {
      method: req.method,
      headers,
      body: req.method === 'GET' || req.method === 'HEAD' ? undefined : await req.arrayBuffer(),
      cache: 'no-store',
      redirect: 'manual',
    });
    const out = new Headers();
    for (const name of FORWARD_RESPONSE_HEADERS) {
      const value = upstream.headers.get(name);
      if (value) out.set(name, value);
    }
    const location = upstream.headers.get('location');
    if (location) {
      // JAX-RS makes relative Location values absolute with the Docker hostname.
      // Restore same-origin redirects so the visitor can reach static downloads.
      try {
        const destination = new URL(location, backend);
        const internalOrigin = new URL(backend).origin;
        out.set('location', destination.origin === internalOrigin
          ? `${destination.pathname}${destination.search}${destination.hash}`
          : location);
      } catch {
        out.set('location', location);
      }
    }
    return new Response(upstream.body, { status: upstream.status, headers: out });
  } catch {
    return Response.json({ message: 'Backend is unreachable' }, { status: 502 });
  }
}

export { proxy as GET, proxy as POST, proxy as PUT, proxy as DELETE };
