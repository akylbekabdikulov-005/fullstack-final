import type { CatalogGame } from '@/types';
import { messages, type Locale } from '@/i18n/messages';

export function UpdatesSection({ game, locale }: { game: CatalogGame; locale: Locale }) {
  const t = messages[locale].updates;
  const published = (game.downloads ?? []).find((download) => /^https:\/\/\S+$/i.test(download.file) || /^\/downloads\/[A-Za-z0-9._-]+\.apk$/.test(download.file));

  return (
    <section id="updates" className="scroll-mt-24 py-8" aria-labelledby="updates-title">
      <h2 id="updates-title" className="mb-5 text-2xl font-semibold tracking-tight">{t.title}</h2>
      <div className="rounded-3xl border border-[#CCD2DE] bg-[#F5F7FA] p-6 dark:border-[#292D38] dark:bg-[#171A23] sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm text-neutral-600 dark:text-neutral-400">{t.current}</p>
            <p className="mt-1 text-xl font-semibold">{published?.version || game.releaseTag || t.notPublished}</p>
          </div>
          <span className="chip">{messages[locale].content.status}</span>
        </div>
        {game.releasedAt && <p className="mt-3 text-sm text-neutral-600 dark:text-neutral-400">{t.releaseDate}: {game.releasedAt.slice(0, 10)}</p>}
        {game.updates && game.updates.length > 0 ? (
          <ol className="mt-6 space-y-5 border-t border-neutral-200 pt-6 dark:border-neutral-800">
            {game.updates.map((update) => (
              <li key={`${update.date}-${update.title}`}>
                <time dateTime={update.date} className="text-sm text-neutral-500">{update.date}</time>
                <h3 className="mt-1 font-semibold">{update.title}</h3>
                <p className="mt-1 text-neutral-600 dark:text-neutral-400">{update.description}</p>
              </li>
            ))}
          </ol>
        ) : (
          <p className="mt-6 border-t border-neutral-200 pt-6 text-neutral-600 dark:border-neutral-800 dark:text-neutral-400">
            {t.empty}
          </p>
        )}
      </div>
    </section>
  );
}
