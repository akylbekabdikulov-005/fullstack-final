import type { CatalogImage } from '@/types';

/**
 * Responsive <img> over pre-generated WebP variants (tools/media.mjs writes
 * `name-480.webp`, `name-960.webp`, ... next to `name.webp`). Lazy by default;
 * width/height reserve the space so nothing jumps while loading.
 */
export function Img({
  image,
  sizes,
  className,
  priority = false,
}: {
  image: CatalogImage;
  sizes: string;
  className?: string;
  priority?: boolean;
}) {
  const stem = image.src.replace(/\.webp$/i, '');
  const srcSet = image.widths?.length ? image.widths.map((w) => `${stem}-${w}.webp ${w}w`).join(', ') : undefined;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- images come from the media storage, already optimised
    <img
      src={image.src}
      srcSet={srcSet}
      sizes={srcSet ? sizes : undefined}
      width={image.width}
      height={image.height}
      alt={image.alt}
      loading={priority ? undefined : 'lazy'} // eager is the default; an explicit attribute makes React emit a duplicate <link rel=preload> for src
      decoding="async"
      className={className}
    />
  );
}
