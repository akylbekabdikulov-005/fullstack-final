'use client';

import { useState } from 'react';
import { Apple, Monitor, Smartphone } from 'lucide-react';
import { formatBytes } from '@/lib/format';
import { messages, type Locale } from '@/i18n/messages';
import type { CatalogGame } from '@/types';

type Platform = 'android' | 'windows' | 'macos';

export function SystemRequirements({ game, locale }: { game: CatalogGame; locale: Locale }) {
  const [platform, setPlatform] = useState<Platform>('android');
  const t = messages[locale].home;
  const android = game.downloads?.find((download) => download.id === 'android');
  const tabs = [
    { id: 'android' as const, label: 'Android', icon: Smartphone },
    { id: 'windows' as const, label: 'Windows', icon: Monitor },
    { id: 'macos' as const, label: 'macOS', icon: Apple },
  ];

  const rows = (items: [string, string][]) => (
    <dl className="text-sm sm:text-base">
      {items.map(([label, value]) => (
        <div key={label} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-[#DDE2EB] py-3 last:border-0 dark:border-[#292D38]">
          <dt className="text-[#55708B] dark:text-[#9FB0C8]">{label}:</dt>
          <dd className="text-right font-semibold">{value}</dd>
        </div>
      ))}
    </dl>
  );
  const card = (content: React.ReactNode) => (
    <div className="rounded-2xl border border-[#CCD2DE] bg-[#F5F7FA] p-5 dark:border-[#292D38] dark:bg-[#171A23] sm:p-7">{content}</div>
  );

  return (
    <div>
      <div role="tablist" aria-label={t.requirements} className="mb-5 inline-flex max-w-full flex-wrap rounded-2xl border border-[#CCD2DE] bg-[#F5F7FA] p-1 dark:border-[#292D38] dark:bg-[#171A23]">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button key={id} type="button" role="tab" aria-selected={platform === id} onClick={() => setPlatform(id)}
            className={`inline-flex min-h-11 items-center gap-2 rounded-xl px-4 text-sm font-semibold transition ${platform === id ? 'bg-[#C8102E] text-white' : 'text-[#42526A] hover:text-[#C8102E] dark:text-[#C7CBD5] dark:hover:text-white'}`}>
            <Icon className="h-4 w-4" aria-hidden /> {label}
          </button>
        ))}
      </div>

      <div role="tabpanel">
        {platform === 'android' && (
          <>
            <p className="mb-5 max-w-3xl text-sm text-neutral-600 dark:text-neutral-400">{t.androidRequirementsNote}</p>
            <div className="max-w-2xl">{card(rows([
              [t.androidRequirementLabels[0], 'Android 8.0+'],
              [t.androidRequirementLabels[1], 'ARM64 (arm64-v8a)'],
              [t.androidRequirementLabels[2], formatBytes(android?.sizeBytes ?? 0) || '—'],
            ]))}</div>
          </>
        )}

        {platform === 'windows' && (
          <>
            <p className="mb-5 max-w-3xl text-sm text-neutral-600 dark:text-neutral-400">{t.requirementsNote}</p>
            {game.requirements ? (
              <div className="grid gap-5 lg:grid-cols-2">
                {(['minimum', 'recommended'] as const).map((tier, tierIndex) => <div key={tier}>{card(
                  <div>
                    <h3 className={`mb-4 text-sm font-bold uppercase tracking-wide ${tierIndex === 0 ? 'text-[#C8102E]' : 'text-[#3B63C9] dark:text-[#7894FF]'}`}>{t.requirementTiers[tierIndex]}</h3>
                    {rows((['os', 'cpu', 'ram', 'gpu', 'storage'] as const).map((key, index) => [t.requirementLabels[index], game.requirements?.[tier]?.[key] ?? '—']))}
                  </div>
                )}</div>)}
              </div>
            ) : <p className="text-neutral-600 dark:text-neutral-400">{t.requirementsEmpty}</p>}
          </>
        )}

        {platform === 'macos' && (
          <>
            <p className="mb-5 max-w-3xl text-sm text-neutral-600 dark:text-neutral-400">{t.macRequirementsNote}</p>
            <div className="max-w-2xl">{card(rows([
              [t.macArchitecture, 'Apple Silicon (ARM64)'],
              [t.requirements, t.macUnknown],
            ]))}</div>
          </>
        )}
      </div>
    </div>
  );
}
