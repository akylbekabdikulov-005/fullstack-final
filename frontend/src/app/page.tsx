import { headers } from 'next/headers';
import { DownloadList } from '@/components/DownloadList';
import { FeedbackSection } from '@/components/FeedbackSection';
import { Gallery } from '@/components/Gallery';
import { Img } from '@/components/Img';
import { InstallCommands } from '@/components/InstallCommands';
import { PlayEmbed } from '@/components/PlayEmbed';
import { VideoPlayer } from '@/components/VideoPlayer';
import { SystemRequirements } from '@/components/SystemRequirements';
import { UpdatesSection } from '@/components/UpdatesSection';
import { requestOrigin } from '@/lib/installers';
import { getSite } from '@/lib/site';
import { getLocale } from '@/i18n/server';
import { messages } from '@/i18n/messages';

// The site is the page of its one game; the game comes from the backend at request time.
export const dynamic = 'force-dynamic';

function Section({ id, title, children }: { id?: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-24 py-8">
      <h2 className="mb-5 text-2xl font-semibold tracking-tight">{title}</h2>
      {children}
    </section>
  );
}

export default async function HomePage() {
  const locale = await getLocale();
  const m = messages[locale];
  const site = await getSite().catch(() => undefined);
  if (!site) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-32 text-center sm:px-6">
        <h1 className="text-3xl font-semibold tracking-tight">{m.home.unavailable}</h1>
        <p className="mt-3 text-neutral-600 dark:text-neutral-400">{m.home.retry}</p>
      </section>
    );
  }
  const { game } = site;
  const origin = requestOrigin(await headers());
  const ids = (game.downloads ?? []).filter((d) => /^https:\/\/\S+$/i.test(d.file) && /^[0-9a-f]{64}$/i.test(d.sha256 ?? '')).map((d) => d.id);
  const installers = [...(ids.includes('windows') ? ['windows' as const] : []), ...(ids.includes('macos-arm64') ? ['mac' as const] : [])];

  return (
    <>
      <article className="mx-auto max-w-6xl px-4 pb-20 pt-10 sm:px-6 sm:pt-16">
        <header>
          <div className="flex flex-wrap items-center gap-2">
            <span className="chip">{m.content.status}</span>
            {game.genres.map((g) => (
              <span key={g} className="chip">{g}</span>
            ))}
            {game.platforms.map((p) => (
              <span key={p} className="chip">{p}</span>
            ))}
          </div>
          <h1 className="mt-6 text-balance text-5xl font-black tracking-tight sm:text-7xl">{game.title}</h1>
          <p className="mt-4 max-w-2xl text-balance text-xl text-neutral-600 dark:text-neutral-300 sm:text-2xl">{m.home.tagline}</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <a className="btn-primary" href="#download">{m.home.download}</a>
            <a className="btn-ghost" href="#updates">{m.nav.updates}</a>
          </div>
        </header>

        <div className="mt-8">
          {game.play ? (
            <div id="play" className="scroll-mt-24">
              <PlayEmbed src={game.play.src} title={game.title} poster={game.cover} aspect={game.play.aspect} />
            </div>
          ) : (
            <div className="overflow-hidden rounded-3xl border border-[#CCD2DE] shadow-2xl shadow-[#C8102E]/10 dark:border-[#292D38]">
              <Img image={{ ...game.cover, alt: m.content.coverAlt }} priority sizes="(min-width: 1024px) 1024px, 100vw" className="aspect-video w-full object-cover" />
            </div>
          )}
          <p className="mt-3 text-sm text-neutral-600 dark:text-neutral-400">{m.home.concept}</p>
        </div>

        {game.features && game.features.length > 0 && (
          <Section id="features" title={m.home.features}>
            <p className="mb-5 max-w-2xl text-neutral-600 dark:text-neutral-400">{m.home.featuresHint}</p>
            <div className="grid gap-4 md:grid-cols-3">
              {game.features.map((feature, i) => (
                <div key={feature.title} className="rounded-2xl border border-[#CCD2DE] bg-[#F5F7FA] p-6 dark:border-[#292D38] dark:bg-[#171A23]">
                  <h3 className="text-lg font-semibold">{m.content.features[i]?.title ?? feature.title}</h3>
                  <p className="mt-2 leading-relaxed text-neutral-600 dark:text-neutral-400">{m.content.features[i]?.description ?? feature.description}</p>
                </div>
              ))}
            </div>
          </Section>
        )}

        <Section id="download" title={m.home.download}>
          <p className="mb-5 max-w-2xl text-neutral-600 dark:text-neutral-400">{m.home.downloadHint}</p>
          <DownloadList downloads={game.downloads ?? []} locale={locale} />
          {installers.length > 0 && <div className="mt-6"><InstallCommands origin={origin} platforms={installers} /></div>}
        </Section>

        <UpdatesSection game={game} locale={locale} />

        <Section id="about" title={m.home.about}>
          <div className="max-w-2xl space-y-4 text-lg leading-relaxed text-neutral-700 dark:text-neutral-300">
            {game.description.map((p, i) => (
              <p key={i}>{m.content.description[i] ?? p}</p>
            ))}
          </div>
        </Section>

        {game.videos.length > 0 && (
          <Section id="video" title={m.home.video}>
            <p className="mb-4 text-sm text-neutral-600 dark:text-neutral-400">{m.home.videoHint}</p>
            <VideoPlayer videos={game.videos} />
          </Section>
        )}

        {game.screenshots.length > 0 && (
          <Section id="screenshots" title={m.home.gallery}>
            <p className="mb-4 text-sm text-neutral-600 dark:text-neutral-400">{m.home.galleryHint}</p>
            <Gallery images={game.screenshots.map((image, i) => ({ ...image, alt: m.content.galleryAlts[i] ?? image.alt }))} locale={locale} />
          </Section>
        )}

        <Section id="requirements" title={m.home.requirements}>
          <SystemRequirements game={game} locale={locale} />
        </Section>
      </article>
      <FeedbackSection locale={locale} />
    </>
  );
}
