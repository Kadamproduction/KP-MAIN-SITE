'use client';

import { useEffect, useState } from 'react';

interface PageLoaderProps {
  onComplete: () => void;
  isReady: boolean;
}

/**
 * Splash curtain driven only by CSS classes. No framer-motion style prop means
 * no inline style attribute is ever rendered under the nonce CSP.
 */
export default function PageLoader({ onComplete, isReady }: PageLoaderProps) {
  const [showLogo, setShowLogo] = useState(true);
  const [isActive, setIsActive] = useState(true);

  useEffect(() => {
    if (isReady) {
      setShowLogo(false);

      const exitTimer = setTimeout(() => {
        setIsActive(false);
        onComplete();
      }, 700);

      return () => clearTimeout(exitTimer);
    }
  }, [isReady, onComplete]);

  if (!isActive) return null;

  return (
    <div className="fixed inset-0 z-[9999] overflow-hidden flex pointer-events-none">
      <div
        className={`kp-loader-curtain absolute inset-0 bg-zinc-950 pointer-events-auto flex flex-col items-center justify-center${
          isReady ? ' kp-loader-curtain-up' : ''
        }`}
      >
        <div className="relative z-10 flex flex-col items-center justify-center p-6">
          {showLogo && (
            <div className={`kp-loader-content flex flex-col items-center gap-6 pointer-events-auto${isReady ? ' kp-loader-fade' : ''}`}>
              <div className="kp-splash-logo">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/logo.png" alt="" width={176} height={176} />
              </div>
              <div className="kp-loader-letters flex flex-row justify-center whitespace-nowrap overflow-visible">
                {"KADAM PRODUCTION".split("").map((char, cIdx) => (
                  <span
                    key={cIdx}
                    className="kp-loader-letter text-2xl sm:text-4xl md:text-5xl font-semibold tracking-[0.06em] sm:tracking-[0.12em] text-white uppercase"
                  >
                    {char === " " ? "\u00A0" : char}
                  </span>
                ))}
              </div>
              <div className="w-40 h-[2px] bg-white/10 rounded-full overflow-hidden relative">
                <div
                  className={`kp-loader-progress absolute top-0 bottom-0 left-0 bg-gradient-to-r from-purple-500 to-pink-500 shadow-[0_0_10px_#a855f7]${
                    isReady ? ' kp-loader-progress-done' : ''
                  }`}
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
