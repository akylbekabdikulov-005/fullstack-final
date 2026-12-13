'use client';

import { useState } from 'react';
import { Play } from 'lucide-react';
import type { CatalogVideo } from '@/types';
import { Img } from './Img';

/**
 * Never autoplays. A file video loads nothing but the poster until pressed (preload="none");
 * a YouTube video is a click-to-load facade, so no third-party request happens before the click.
 */
export function VideoPlayer({ videos }: { videos: CatalogVideo[] }) {
  const [active, setActive] = useState(0);
  const [armed, setArmed] = useState(false); // YouTube iframe is mounted only after a click
  const video = videos[active];
  if (!video) return null;

  return (
    <div>
      <div className="relative aspect-video overflow-hidden rounded-3xl border border-neutral-200 bg-neutral-950 dark:border-neutral-800">
        {video.type === 'file' && video.src ? (
          <video key={video.src} controls playsInline preload="none" poster={video.poster?.src} className="h-full w-full" aria-label={video.title}>
            <source src={video.src} type="video/mp4" />
            Your browser cannot play this video. <a href={video.src}>Download it</a>.
          </video>
        ) : armed && video.id ? (
          <iframe
            key={video.id}
            src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(video.id)}?autoplay=1&rel=0`}
            title={video.title}
            allow="accelerometer; autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            className="h-full w-full"
          />
        ) : (
          <button type="button" onClick={() => setArmed(true)} className="group relative block h-full w-full" aria-label={`Play video: ${video.title}`}>
            {video.poster && (
              <Img image={video.poster} sizes="(min-width: 1024px) 720px, 100vw" className="h-full w-full object-cover opacity-80 transition group-hover:opacity-100" />
            )}
            <span className="absolute inset-0 flex items-center justify-center">
              <span className="flex h-16 w-16 items-center justify-center rounded-full bg-white text-neutral-950 shadow-xl">
                <Play className="ml-1 h-7 w-7" fill="currentColor" aria-hidden />
              </span>
            </span>
          </button>
        )}
      </div>

      {videos.length > 1 && (
        <ul className="mt-3 flex flex-wrap gap-2">
          {videos.map((v, i) => (
            <li key={v.title + i}>
              <button
                type="button"
                aria-pressed={i === active}
                onClick={() => {
                  setActive(i);
                  setArmed(false);
                }}
                className={`rounded-full border px-4 py-2 text-sm transition ${
                  i === active
                    ? 'border-neutral-950 bg-neutral-950 text-white dark:border-white dark:bg-white dark:text-neutral-950'
                    : 'border-neutral-300 hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-900'
                }`}
              >
                {v.title}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
