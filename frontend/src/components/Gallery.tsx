'use client';

import { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { CatalogImage } from '@/types';
import type { Locale } from '@/i18n/messages';
import { Img } from './Img';

/** Horizontal media gallery with a native lightbox for images. */
export function Gallery({ images, locale }: { images: CatalogImage[]; locale: Locale }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const stripRef = useRef<HTMLUListElement>(null);
  const [index, setIndex] = useState(0);
  const [isOpen, setIsOpen] = useState(false); // the full-size <img> is mounted only while the viewer is open

  const open = (i: number) => {
    setIndex(i);
    setIsOpen(true);
    dialogRef.current?.showModal();
  };
  const step = (d: number) => setIndex((i) => (i + d + images.length) % images.length);
  const current = images[index];
  const labels = locale === 'kk'
    ? { previous: 'Алдыңғы', next: 'Келесі', open: 'Суретті ашу', viewer: 'Суреттерді қарау', close: 'Жабу' }
    : locale === 'ru'
      ? { previous: 'Назад', next: 'Вперёд', open: 'Открыть изображение', viewer: 'Просмотр изображений', close: 'Закрыть' }
      : { previous: 'Previous', next: 'Next', open: 'Open image', viewer: 'Image viewer', close: 'Close' };
  const scroll = (direction: number) => stripRef.current?.scrollBy({ left: direction * stripRef.current.clientWidth * 0.85, behavior: 'smooth' });

  return (
    <>
      <div className="mb-3 flex justify-end gap-2">
        <button type="button" onClick={() => scroll(-1)} aria-label={labels.previous} className="rounded-full border border-[#CCD2DE] p-2.5 hover:border-[#C8102E] dark:border-[#343A49]">
          <ChevronLeft className="h-5 w-5" aria-hidden />
        </button>
        <button type="button" onClick={() => scroll(1)} aria-label={labels.next} className="rounded-full border border-[#CCD2DE] p-2.5 hover:border-[#C8102E] dark:border-[#343A49]">
          <ChevronRight className="h-5 w-5" aria-hidden />
        </button>
      </div>
      <ul ref={stripRef} className="gallery-strip flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth pb-4">
        {images.map((img, i) => (
          <li key={img.src} className="w-[min(85vw,500px)] shrink-0 snap-start">
            <button
              type="button"
              onClick={() => open(i)}
              aria-label={`${labels.open} ${i + 1}/${images.length}: ${img.alt}`}
              className="block w-full overflow-hidden rounded-2xl border border-neutral-200 bg-neutral-100 dark:border-neutral-800 dark:bg-neutral-900"
            >
              <Img
                image={img}
                sizes="(min-width: 1024px) 500px, 85vw"
                className="aspect-video w-full object-cover transition duration-300 hover:scale-[1.04]"
              />
            </button>
            <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-400">{img.alt}</p>
          </li>
        ))}
      </ul>

      <dialog
        ref={dialogRef}
        aria-label={labels.viewer}
        onClose={() => setIsOpen(false)}
        onClick={(e) => e.target === dialogRef.current && dialogRef.current?.close()}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') step(1);
          if (e.key === 'ArrowLeft') step(-1);
        }}
        className="m-auto w-[min(96vw,1200px)] max-w-none overflow-visible bg-transparent p-0 text-white"
      >
        {isOpen && current && (
          <figure>
            {/* eslint-disable-next-line @next/next/no-img-element -- full-size file, loaded only when the viewer is open */}
            <img src={current.src} alt={current.alt} className="max-h-[80vh] w-full rounded-xl object-contain" />
            <figcaption className="mt-3 flex items-center justify-between gap-3 text-sm">
              <span>
                {current.alt} <span className="text-neutral-400">({index + 1}/{images.length})</span>
              </span>
              <span className="flex gap-2">
                {images.length > 1 && (
                  <>
                    <button type="button" onClick={() => step(-1)} aria-label={labels.previous} className="rounded-full bg-white/10 p-2.5 hover:bg-white/20">
                      <ChevronLeft className="h-5 w-5" aria-hidden />
                    </button>
                    <button type="button" onClick={() => step(1)} aria-label={labels.next} className="rounded-full bg-white/10 p-2.5 hover:bg-white/20">
                      <ChevronRight className="h-5 w-5" aria-hidden />
                    </button>
                  </>
                )}
                <button type="button" onClick={() => dialogRef.current?.close()} aria-label={labels.close} className="rounded-full bg-white/10 p-2.5 hover:bg-white/20">
                  <X className="h-5 w-5" aria-hidden />
                </button>
              </span>
            </figcaption>
          </figure>
        )}
      </dialog>
    </>
  );
}
