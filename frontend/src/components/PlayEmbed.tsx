'use client';

import { useRef, useState } from 'react';
import { Maximize, Play, X } from 'lucide-react';
import type { CatalogImage } from '@/types';
import { Img } from './Img';

/**
 * Runs a browser build (WebGL / HTML5 / WASM export with an index.html) in an iframe.
 * Nothing is downloaded until the visitor presses Play; builds can be tens of megabytes.
 * Only embed builds you made yourself: they run with scripts enabled.
 */
export function PlayEmbed({ src, title, poster, aspect = '16 / 9' }: { src: string; title: string; poster: CatalogImage; aspect?: string }) {
  const [running, setRunning] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  return (
    <div>
      <div ref={box} style={{ aspectRatio: aspect }} className="relative overflow-hidden rounded-3xl border border-neutral-200 bg-neutral-950 dark:border-neutral-800">
        {running ? (
          <iframe
            src={src}
            title={`${title} (playable build)`}
            allow="fullscreen; gamepad; autoplay; pointer-lock"
            sandbox="allow-scripts allow-same-origin allow-pointer-lock allow-popups"
            className="h-full w-full"
          />
        ) : (
          <button type="button" onClick={() => setRunning(true)} className="group relative block h-full w-full" aria-label={`Play ${title} in your browser`}>
            <Img image={poster} sizes="(min-width: 1024px) 1100px, 100vw" className="h-full w-full object-cover opacity-70 transition group-hover:opacity-90" />
            <span className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-white">
              <span className="flex h-20 w-20 items-center justify-center rounded-full bg-white text-neutral-950 shadow-2xl transition group-hover:scale-105">
                <Play className="ml-1 h-9 w-9" fill="currentColor" aria-hidden />
              </span>
              <span className="text-lg font-semibold drop-shadow">Play in browser</span>
            </span>
          </button>
        )}
      </div>
      {running && (
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" className="btn-ghost !min-h-10" onClick={() => box.current?.requestFullscreen?.()}>
            <Maximize className="h-4 w-4" aria-hidden /> Fullscreen
          </button>
          <button type="button" className="btn-ghost !min-h-10" onClick={() => setRunning(false)}>
            <X className="h-4 w-4" aria-hidden /> Stop
          </button>
        </div>
      )}
    </div>
  );
}
