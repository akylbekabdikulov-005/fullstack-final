import 'server-only';
import type { Site } from '@/types';

// Server-side fetch straight to the backend (Docker network), cached for 15 s.
export async function getSite(): Promise<Site> {
  const backend = process.env.INTERNAL_BACKEND_URL || 'http://localhost:8080';
  const res = await fetch(`${backend}/api/v1/game`, { next: { revalidate: 15 } });
  if (!res.ok) throw new Error(`Game request failed: ${res.status}`);
  return res.json() as Promise<Site>;
}
