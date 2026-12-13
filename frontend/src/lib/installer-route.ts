import 'server-only';
import { getSite } from '@/lib/site';
import { InstallerKind, renderInstaller, requestOrigin } from '@/lib/installers';

/** The site's game; ?launch=0 to not start the game after installing. */
export async function installerResponse(req: Request, kind: InstallerKind): Promise<Response> {
  const url = new URL(req.url);
  const headers = { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' };
  const fail = (msg: string, status: number) =>
    new Response(kind === 'mac' ? `echo "Error: ${msg}" >&2; exit 1\n` : `throw '${msg}'\n`, { status, headers });
  try {
    const { game, studio } = await getSite();
    const script = renderInstaller(kind, game, requestOrigin(req.headers), url.searchParams.get('launch') !== '0', studio?.name);
    if (!script) return fail(`no ${kind === 'mac' ? 'macOS' : 'Windows'} build of the game yet`, 404);
    return new Response(kind === 'windows' ? script.replace(/\r?\n/g, '\r\n') : script, { headers });
  } catch {
    return fail('installer temporarily unavailable, try again in a minute', 503);
  }
}
