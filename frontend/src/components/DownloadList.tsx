'use client';

import { useState } from 'react';
import { Apple, Download, Monitor, Smartphone } from 'lucide-react';
import { downloadUrl } from '@/lib/api';
import { formatBytes } from '@/lib/format';
import type { CatalogDownload } from '@/types';
import { messages, type Locale } from '@/i18n/messages';

type Os = 'android' | 'windows' | 'macos';

const available = (download: CatalogDownload) => /^https:\/\/\S+$/i.test(download.file) || /^\/downloads\/[A-Za-z0-9._-]+\.apk$/.test(download.file);
const matches = (download: CatalogDownload, os: Os) =>
  os === 'macos' ? download.id.startsWith('mac') : download.id.startsWith(os);

export function DownloadList({ downloads, locale }: { downloads: CatalogDownload[]; locale: Locale }) {
  const [os, setOs] = useState<Os>('android');
  const t = messages[locale].downloads;
  const downloadIds = ['android', 'windows-setup', 'windows', 'macos-arm64'];

  const selected = downloads.filter((download) => matches(download, os));
  const hasBuild = selected.some(available);

  return (
    <div>
      <div role="tablist" aria-label={t.os} className="mb-5 inline-flex max-w-full flex-wrap rounded-2xl border border-[#CCD2DE] bg-[#F5F7FA] p-1 dark:border-[#292D38] dark:bg-[#171A23]">
        {(['android', 'windows', 'macos'] as const).map((option) => {
          const Icon = option === 'android' ? Smartphone : option === 'windows' ? Monitor : Apple;
          return (
            <button
              key={option}
              type="button"
              role="tab"
              aria-selected={os === option}
              onClick={() => setOs(option)}
              className={`inline-flex min-h-11 items-center gap-2 rounded-xl px-5 text-sm font-semibold transition ${os === option ? 'bg-[#C8102E] text-white' : 'text-[#42526A] hover:text-[#C8102E] dark:text-[#C7CBD5] dark:hover:text-white'}`}
            >
              <Icon className="h-4 w-4" aria-hidden /> {option === 'android' ? 'Android' : option === 'windows' ? 'Windows' : 'macOS'}
            </button>
          );
        })}
      </div>

      <div role="tabpanel" className="grid gap-4 sm:grid-cols-2">
        {selected.map((download) => {
          const size = formatBytes(download.sizeBytes);
          const index = downloadIds.indexOf(download.id);
          return (
            <article key={download.id} className="flex flex-col rounded-2xl border border-[#CCD2DE] bg-[#F5F7FA] p-5 dark:border-[#292D38] dark:bg-[#171A23]">
              <h3 className="text-lg font-semibold">{index >= 0 ? t.platforms[index] : download.platform}</h3>
              <p className="mt-2 flex-1 text-sm text-neutral-600 dark:text-neutral-400">
                {available(download)
                  ? `${t.version} ${download.version || t.current}${size ? ` · ${size}` : ''}`
                  : t.preparing}
              </p>
              {available(download) ? (
                <a href={downloadUrl(download.id)} rel="nofollow" className="btn-primary mt-5 w-full">
                  <Download className="h-4 w-4" aria-hidden /> {t.download}
                </a>
              ) : (
                <button type="button" disabled className="btn-primary mt-5 w-full opacity-55">
                  {t.soon}
                </button>
              )}
              {download.note && <p className="mt-3 text-sm text-neutral-500 dark:text-neutral-400">{index >= 0 ? t.notes[index] : download.note}</p>}
              {available(download) && download.sha256 && (
                <p className="mt-3 break-all text-xs text-neutral-500">SHA-256: {download.sha256}</p>
              )}
            </article>
          );
        })}
        {selected.length === 0 && <p className="text-neutral-600 dark:text-neutral-400">{t.absent}</p>}
      </div>
      {!hasBuild && <p className="mt-4 text-sm text-neutral-600 dark:text-neutral-400">{t.unavailable}</p>}
      {os === 'android' && hasBuild && (
        <p className="mt-4 max-w-2xl text-sm text-neutral-600 dark:text-neutral-400">
          {t.androidAdvice}
        </p>
      )}
    </div>
  );
}
