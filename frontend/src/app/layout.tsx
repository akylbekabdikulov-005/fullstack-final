import type { Metadata, Viewport } from 'next';
import { AuthProvider } from '@/context/AuthContext';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { getSite } from '@/lib/site';
import { getLocale } from '@/i18n/server';
import { messages } from '@/i18n/messages';

// The game comes from the backend at request time (never at `next build`).
export const dynamic = 'force-dynamic';

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#0D1018' },
  ],
};

async function site() {
  try {
    const { studio, game } = await getSite();
    return { studio: studio.name, title: game.title, tagline: game.tagline, cover: game.cover.src };
  } catch {
    return { studio: 'GTA NARXOZ', title: 'GTA NARXOZ', tagline: '', cover: '' }; // backend down: the shell must still render
  }
}

export async function generateMetadata(): Promise<Metadata> {
  const s = await site();
  const locale = await getLocale();
  const tagline = messages[locale].home.tagline;
  const image = /^https?:\/\//.test(s.cover) ? [s.cover] : undefined; // og:image must be absolute
  return {
    title: { default: s.title, template: `%s · ${s.title}` },
    description: tagline,
    openGraph: { title: s.title, description: tagline, images: image },
  };
}

// Runs before first paint so the page never flashes the wrong theme.
const themeScript = `(function(){try{var t=localStorage.getItem('theme');document.documentElement.classList.toggle('dark',t?t==='dark':true)}catch(e){document.documentElement.classList.add('dark')}})()`;

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const { studio, title } = await site();
  const locale = await getLocale();
  return (
    <html lang={locale} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="flex min-h-screen flex-col font-sans">
        <a
          href="#main"
          className="sr-only z-50 rounded-full bg-white px-4 py-2 text-neutral-950 focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
        >
          {messages[locale].skip}
        </a>
        <AuthProvider>
          <SiteHeader title={title} locale={locale} />
          <main id="main" className="flex-1">
            {children}
          </main>
          <SiteFooter studioName={studio || title} locale={locale} />
        </AuthProvider>
      </body>
    </html>
  );
}
