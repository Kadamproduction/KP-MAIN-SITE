'use client';

interface FlipTextProps {
  text: string;
  className?: string;
  delay?: number;
}

/**
 * Animated heading rebuilt with CSS animations only. No inline style is
 * emitted on the server or the client, so the nonce-only style CSP holds.
 * The optional delay is kept in the prop shape for existing callers.
 */
export default function FlipText({ text, className = '' }: FlipTextProps) {
  const letters = Array.from(text);

  return (
    <h2 className={`kp-flip-text flex flex-wrap justify-center font-black select-none ${className}`}>
      {letters.map((char, index) => (
        <span
          key={index}
          className={`kp-flip-letter inline-block${char === ' ' ? ' whitespace-pre' : ''}`}
        >
          {char}
        </span>
      ))}
    </h2>
  );
}
