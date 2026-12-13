'use client';

import { useEffect, useState } from 'react';
import { Apple, Check, Copy, Monitor } from 'lucide-react';

type Os = 'windows' | 'mac';

const STEPS: Record<Os, { label: string; icon: typeof Apple; where: string; after: string }> = {
  windows: {
    label: 'Windows',
    icon: Monitor,
    where: 'Press Win, type PowerShell, open it and paste:',
    after: 'Installs for your user (no admin rights), adds Start menu and desktop shortcuts. Remove it in Settings > Apps.',
  },
  mac: {
    label: 'macOS (Apple Silicon)',
    icon: Apple,
    where: 'Press Cmd+Space, type Terminal, open it and paste:',
    after: 'Installs into Applications and opens the game, no Gatekeeper warning. Same command again updates it.',
  },
};

/** One-command install, the way real apps do it. The script itself is rendered by /install.sh and /install.ps1. */
export function InstallCommands({ origin, platforms }: { origin: string; platforms: Os[] }) {
  const [os, setOs] = useState<Os>(platforms[0]);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    // Preselect the visitor's OS when we have a build for it.
    const mac = /Mac/i.test(navigator.userAgent);
    const guess: Os = mac ? 'mac' : 'windows';
    if (platforms.includes(guess)) setOs(guess);
  }, [platforms]);

  const command = os === 'mac' ? `curl -fsSL ${origin}/install.sh | bash` : `irm ${origin}/install.ps1 | iex`;
  const step = STEPS[os];

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(command);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard blocked: the text is selectable */
    }
  };

  return (
    <div className="max-w-2xl rounded-3xl border border-neutral-200 p-5 dark:border-neutral-800">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base font-semibold">Install with one command</h2>
        <div role="tablist" aria-label="Operating system" className="inline-flex rounded-full bg-neutral-100 p-1 dark:bg-neutral-900">
          {platforms.map((p) => {
            const Icon = STEPS[p].icon;
            return (
              <button
                key={p}
                type="button"
                role="tab"
                aria-selected={os === p}
                onClick={() => setOs(p)}
                className={`inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-sm transition ${
                  os === p ? 'bg-white font-medium shadow-sm dark:bg-neutral-800' : 'text-neutral-600 hover:text-neutral-950 dark:text-neutral-400 dark:hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden /> {STEPS[p].label}
              </button>
            );
          })}
        </div>
      </div>

      <p className="mt-4 text-sm text-neutral-600 dark:text-neutral-400">{step.where}</p>
      <div className="mt-2 flex items-stretch gap-2">
        <code className="min-w-0 flex-1 select-all overflow-x-auto whitespace-nowrap rounded-2xl bg-neutral-950 px-4 py-3 font-mono text-sm text-neutral-100 dark:bg-black">
          {command}
        </code>
        <button type="button" onClick={copy} aria-label="Copy command" className="btn-ghost shrink-0 !rounded-2xl !px-4">
          {copied ? <Check className="h-4 w-4 text-emerald-600" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
          <span className="hidden sm:inline">{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </div>
      <p className="mt-3 text-sm text-neutral-600 dark:text-neutral-400">
        {step.after}{' '}
        <a href={os === 'mac' ? '/install.sh' : '/install.ps1'} target="_blank" rel="noopener" className="underline underline-offset-4">
          Read the script
        </a>
        .
      </p>
    </div>
  );
}
