import type { ImgHTMLAttributes } from 'react';

type KpImageProps = Omit<ImgHTMLAttributes<HTMLImageElement>, 'src'> & {
  src: string;
  alt: string;
  fill?: boolean;
  sizes?: string;
  quality?: number;
  priority?: boolean;
};

/**
 * Plain image element with the subset of next/image props used on this site.
 * It deliberately emits no inline style attribute, so the nonce-only style
 * CSP stays strict. Fill images use utility classes for the same box layout.
 */
export default function KpImage({
  fill,
  sizes,
  quality: _quality,
  priority,
  className = '',
  loading,
  decoding,
  ...rest
}: KpImageProps) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      {...rest}
      sizes={sizes}
      loading={loading ?? (priority ? 'eager' : 'lazy')}
      decoding={decoding ?? 'async'}
      className={`${fill ? 'absolute inset-0 h-full w-full ' : ''}${className}`}
    />
  );
}
